import type { WorkflowActor } from '../../shared/access/workflow-actor.types.js';
import type { PoolClient } from 'pg';
import {
  InvalidWorkflowGraphError,
  STORED_STEP_ID_PATTERN,
  WORKFLOW_VALIDATION_MAX_ISSUES,
  type GraphValidationIssue,
  type GraphValidationResult,
  type WorkflowGraph,
} from '@pertexo/workflow-model';
import { WorkflowEngineError } from '@pertexo/workflow-engine/server';
import { parseWorkflowGraphForPublish } from '@pertexo/workflow-model/server';
import { generatePersistedId } from '@pertexo/database/platform';
import { bindPublicationTables } from '../../data-tables/columns/table-references.js';
import { requireWorkflowCallTargets } from '../../shared/resources/require-workflow-call-targets.js';
import { lockWorkspaceVariableNames } from '../../variables/head.repository.js';
import { lockArtifactReferences } from '../../artifacts/references/lock-references.js';
import { admitWorkflowAuthoring } from '../workflows/admit-graph.js';
import type { AuthoringCatalogs } from '../workflows/catalogs.js';
import { validateApprovalAudience } from './validate-approval-audience.js';
import { stepSettingsIssues } from './step-settings.js';
import { validatePublicationCalls } from './validate-calls.js';
import { connectionReferenceIssues } from './connections.repository.js';
import type { CompiledPublication } from './workflow-publication.types.js';

import { executableSchema } from './publication-state.schemas.js';

type PublicationInspection =
  | Readonly<{
      kind: 'ready';
      validation: Extract<GraphValidationResult, { ok: true }>;
      publication: CompiledPublication;
    }>
  | Readonly<{
      kind: 'graph_refused' | 'resource_refused';
      validation: Extract<GraphValidationResult, { ok: false }>;
      error: InvalidWorkflowGraphError | WorkflowEngineError;
    }>;

/** Inspect the saved graph against current resources before producing an immutable publication. */
export async function compilePublicationGraph(
  client: PoolClient,
  input: WorkflowActor,
  graphJson: WorkflowGraph,
  variant: AuthoringCatalogs,
): Promise<PublicationInspection> {
  const validation = await admitWorkflowAuthoring(
    client,
    variant.validateAuthoringGraph,
    graphJson,
    {
      ...(input.signal === undefined ? {} : { signal: input.signal }),
      workspaceVariableNames: await lockWorkspaceVariableNames(
        client,
        input.workspaceId,
      ),
    },
  );
  if (!validation.ok)
    return {
      kind: 'graph_refused',
      validation,
      error: new InvalidWorkflowGraphError(validation.issues),
    };

  const parsed = await inspectPhase('graph_refused', validation, () => {
    const parsedGraph = parseWorkflowGraphForPublish(
      graphJson,
      variant.definitionCatalog,
    );
    const idIssues = storedStepIdIssues(parsedGraph);
    if (idIssues.length > 0) throw new InvalidWorkflowGraphError(idIssues);
    const settingsIssues = stepSettingsIssues(
      parsedGraph,
      variant.portableCatalog,
    );
    if (settingsIssues.length > 0)
      throw new InvalidWorkflowGraphError(settingsIssues);
    return parsedGraph;
  });
  if (parsed.kind !== 'ready') return parsed;

  const bound = await inspectPhase('resource_refused', validation, async () => {
    const tables = await bindPublicationTables(
      client,
      input.workspaceId,
      parsed.value,
    );
    if (tables.kind === 'refused')
      throw new InvalidWorkflowGraphError(tables.issues);
    const { graph } = tables;
    const connectionIssues = await connectionReferenceIssues(
      client,
      input,
      graph,
    );
    if (connectionIssues.length > 0)
      throw new InvalidWorkflowGraphError(connectionIssues);
    await validateApprovalAudience(client, input.workspaceId, graph);
    await requireWorkflowCallTargets(client, input, graph);
    await lockArtifactReferences(
      client,
      input.workspaceId,
      graph,
      input.actorId,
    );
    return graph;
  });
  if (bound.kind !== 'ready') return bound;

  const { value: graph } = bound;
  // Injected compilers return unknown executable JSON.
  const compiled = await inspectPhase('graph_refused', validation, () =>
    executableSchema.parse(variant.executableCompiler(graph)),
  );
  if (compiled.kind !== 'ready') return compiled;

  const { value: executable } = compiled;
  const dependencies = await inspectPhase(
    'resource_refused',
    validation,
    async () => {
      const versionId = generatePersistedId();
      const { calls } = await validatePublicationCalls(
        client,
        {
          workspaceId: input.workspaceId,
          workflowId: input.workflowId,
          workflowVersionId: versionId,
          executableChecksum: executable.checksum,
        },
        graph,
        validation.expandedInvocations,
      );
      return { versionId, calls };
    },
  );
  if (dependencies.kind !== 'ready') return dependencies;

  return {
    kind: 'ready',
    validation,
    publication: Object.freeze({
      ...dependencies.value,
      checksum: executable.checksum,
      definitionCatalog: variant.definitionCatalog,
      executable,
      graph,
    }),
  };
}

// Keep historical drafts editable and prevent new publications that cannot run.
function storedStepIdIssues(
  graph: WorkflowGraph,
  path = '$',
  issues: GraphValidationIssue[] = [],
): readonly GraphValidationIssue[] {
  for (const node of graph.nodes) {
    if (issues.length === WORKFLOW_VALIDATION_MAX_ISSUES) break;
    const nodePath = `${path}.nodes.${node.id}`;
    if (!STORED_STEP_ID_PATTERN.test(node.id)) {
      issues.push({
        code: 'invalid_graph',
        path: `${nodePath}.id`,
        message:
          'This step has an invalid ID. Replace the step to generate a new ID.',
      });
    }
    if (node.structured !== undefined)
      storedStepIdIssues(
        node.structured.body,
        `${nodePath}.structured.body`,
        issues,
      );
  }
  return issues;
}

type PublicationRefusal = Exclude<PublicationInspection, { kind: 'ready' }>;

async function inspectPhase<T>(
  kind: PublicationRefusal['kind'],
  validation: Extract<GraphValidationResult, { ok: true }>,
  inspect: () => T | Promise<T>,
): Promise<{ kind: 'ready'; value: T } | PublicationRefusal> {
  try {
    return { kind: 'ready', value: await inspect() };
  } catch (error) {
    if (
      !(error instanceof InvalidWorkflowGraphError) &&
      !(
        error instanceof WorkflowEngineError &&
        error.code === 'executable_invalid'
      )
    )
      throw error;
    let graphError: InvalidWorkflowGraphError | undefined;
    if (error instanceof InvalidWorkflowGraphError) graphError = error;
    else if (error.cause instanceof InvalidWorkflowGraphError)
      graphError = error.cause;
    const issues = graphError?.issues ?? [
      { code: 'invalid_graph' as const, path: '$', message: error.message },
    ];
    // Preserve publication's specific error while the draft check presents its issues.
    return {
      kind,
      error: graphError ?? error,
      validation: { ...validation, ok: false, issues },
    };
  }
}
