import type { WorkspaceVariableValues } from '@pertexo/workflow-model';
import { UUID_PATTERN } from '@pertexo/workflow-model';
import {
  PlatformNodeDefinitionUnavailableError,
  resolvePlatformNodeDefinition,
} from '@pertexo/node-catalog';
import {
  normalizeJson,
  type JsonValue,
  resolveValueSource,
  type WorkflowGraph,
  type WorkflowNode,
} from '@pertexo/workflow-model';
import type { ExpressionEvaluator } from '@pertexo/workflow-model/server';

export type NodeValidationIssue = Readonly<{
  path: string;
  code: string;
  message: string;
}>;

type NodeSideEffectDisclosure = Readonly<{
  sideEffectClass: 'safe' | 'idempotent_with_key' | 'unsafe';
  mayContactProvider: boolean;
  mayCauseExternalSideEffect: boolean;
  dryRun: 'not_supported' | 'provider_supported';
}>;

export type PreparedNodePreview = Readonly<{
  definition: Readonly<{ key: string; version: number }>;
  disclosure: NodeSideEffectDisclosure;
  executableNode: Readonly<Record<string, JsonValue>>;
  executor: Readonly<{ key: string; version: number }>;
  integration?: Readonly<{ providerKey: string; operationKey: string }>;
  issues: readonly NodeValidationIssue[];
  resolvedInput: JsonValue;
}>;

const MAX_ISSUES = 100;
const MAX_ISSUE_PATH_LENGTH = 1_024;
const MAX_ISSUE_CODE_LENGTH = 128;
const MAX_ISSUE_MESSAGE_LENGTH = 500;

function issue(
  issues: NodeValidationIssue[],
  value: NodeValidationIssue,
): void {
  if (issues.length < MAX_ISSUES)
    issues.push(
      Object.freeze({
        path: value.path.slice(0, MAX_ISSUE_PATH_LENGTH),
        code: value.code.slice(0, MAX_ISSUE_CODE_LENGTH),
        message: value.message.slice(0, MAX_ISSUE_MESSAGE_LENGTH),
      }),
    );
}

function zodPath(prefix: string, path: readonly PropertyKey[]): string {
  return path.reduce<string>(
    (current, segment) =>
      typeof segment === 'number'
        ? `${current}[${String(segment)}]`
        : `${current}.${String(segment)}`,
    prefix,
  );
}

function disclosure(
  retryClass: 'safe' | 'idempotent-with-key' | 'unsafe',
  integration: unknown,
  capabilities: readonly string[],
): NodeSideEffectDisclosure {
  return Object.freeze({
    sideEffectClass:
      retryClass === 'idempotent-with-key' ? 'idempotent_with_key' : retryClass,
    mayContactProvider: integration !== undefined,
    mayCauseExternalSideEffect:
      retryClass !== 'safe' || capabilities.includes('side_effect_disclosure'),
    dryRun: capabilities.includes('provider_dry_run')
      ? 'provider_supported'
      : 'not_supported',
  });
}

function findNode(graph: WorkflowGraph, nodeId: string): WorkflowNode | null {
  const stack: WorkflowGraph[] = [graph];
  let found: WorkflowNode | null = null;
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined) break;
    for (const node of current.nodes) {
      if (node.id === nodeId) {
        if (found !== null) return null;
        found = node;
      }
      if (node.structured !== undefined) stack.push(node.structured.body);
    }
  }
  return found;
}

export async function prepareNodeValidation(
  input: NodeValidationInput,
): Promise<
  PreparedNodePreview | Readonly<{ issues: readonly NodeValidationIssue[] }>
> {
  const issues: NodeValidationIssue[] = [];
  const node = findNode(input.graph, input.nodeId);
  if (node === null) {
    issue(issues, {
      path: '$.nodeId',
      code: 'node.not_found_or_ambiguous',
      message: 'Selected node does not identify exactly one draft node',
    });
    return Object.freeze({ issues: Object.freeze(issues) });
  }

  let definition;
  try {
    definition = resolvePlatformNodeDefinition(node.definition);
  } catch (error) {
    if (!(error instanceof PlatformNodeDefinitionUnavailableError)) throw error;
    issue(issues, {
      path: '$.definition',
      code: 'node.definition_unavailable',
      message: 'Selected node definition is unavailable',
    });
    return Object.freeze({ issues: Object.freeze(issues) });
  }

  const config = input.pinnedSample
    ? undefined
    : validateNodeSetup(node, definition, issues);
  const mapped: Record<string, JsonValue> = {};
  if (config !== undefined && !input.deferInput)
    await resolveNodeMappings(node, { input, mapped, issues });
  const resolvedInput = normalizeJson(mapped);
  if (config !== undefined && !input.deferInput)
    validateMappedInput(definition, resolvedInput, config, issues);

  return Object.freeze({
    definition: Object.freeze({ ...definition.manifest.definition }),
    disclosure: input.pinnedSample
      ? {
          sideEffectClass: 'safe',
          mayContactProvider: false,
          mayCauseExternalSideEffect: false,
          dryRun: 'not_supported',
        }
      : disclosure(
          definition.manifest.retryClass,
          definition.manifest.integration,
          definition.manifest.capabilities,
        ),
    executableNode: Object.freeze(
      normalizeJson({
        id: node.id,
        definition: node.definition,
        configVersion: node.configVersion,
        config: node.config,
        inputMappings: node.inputMappings,
        connectionRefs: node.connectionRefs,
      }) as Readonly<Record<string, JsonValue>>,
    ),
    executor: Object.freeze({ ...definition.manifest.executor }),
    ...((input.pinnedSample ?? false) ||
    definition.manifest.integration === undefined
      ? {}
      : { integration: Object.freeze({ ...definition.manifest.integration }) }),
    issues: Object.freeze(issues),
    resolvedInput,
  });
}

type NodeValidationInput = Readonly<{
  graph: WorkflowGraph;
  nodeId: string;
  sampleInput?: JsonValue;
  variables?: WorkspaceVariableValues;
  deferInput?: boolean;
  pinnedSample?: boolean;
  expressionEvaluator?: ExpressionEvaluator;
}>;
type PreviewNodeDefinition = ReturnType<typeof resolvePlatformNodeDefinition>;

function validateNodeSetup(
  node: WorkflowNode,
  definition: PreviewNodeDefinition,
  issues: NodeValidationIssue[],
) {
  if (node.configVersion !== definition.manifest.configVersion)
    issue(issues, {
      path: '$.configVersion',
      code: 'node.config_version_incompatible',
      message: 'Selected node configuration version is incompatible',
    });
  const parsedConfig = definition.configSchema.safeParse(node.config);
  if (!parsedConfig.success)
    for (const problem of parsedConfig.error.issues)
      issue(issues, {
        path: zodPath('$.config', problem.path),
        code: 'node.config_invalid',
        message: problem.message,
      });
  const requiredSlots = new Set(definition.manifest.connectionRequirements);
  const optionalSlots = new Set(definition.manifest.optionalConnections);
  if (parsedConfig.success)
    for (const slot of definition.requiredConnectionsForConfig?.(
      parsedConfig.data,
    ) ?? [])
      optionalSlots.delete(slot);
  for (const slot of [...requiredSlots].sort()) {
    const reference = node.connectionRefs[slot];
    if (reference === undefined && optionalSlots.has(slot)) continue;
    if (reference === undefined || !UUID_PATTERN.test(reference))
      issue(issues, {
        path: `$.connectionRefs.${slot}`,
        code: 'node.connection_required',
        message: 'Required connection reference is missing or invalid',
      });
  }
  for (const slot of Object.keys(node.connectionRefs).sort())
    if (!requiredSlots.has(slot))
      issue(issues, {
        path: `$.connectionRefs.${slot}`,
        code: 'node.connection_unexpected',
        message: 'Connection reference is not declared by this definition',
      });
  return parsedConfig;
}

async function resolveNodeMappings(
  node: WorkflowNode,
  {
    input,
    mapped,
    issues,
  }: Readonly<{
    input: NodeValidationInput;
    mapped: Record<string, JsonValue>;
    issues: NodeValidationIssue[];
  }>,
): Promise<void> {
  const runInput = normalizeJson(input.sampleInput ?? {});
  for (const key of Object.keys(node.inputMappings)) {
    const source = node.inputMappings[key];
    if (source === undefined) continue;
    const resolution = await resolveValueSource(
      source,
      { runInput, nodeOutputs: {}, variables: input.variables ?? {} },
      input.expressionEvaluator,
    );
    if (resolution.kind === 'value') mapped[key] = resolution.value;
    else
      issue(issues, {
        path: `$.inputMappings.${key}`,
        code:
          resolution.kind === 'missing'
            ? 'node.mapping_missing'
            : 'node.mapping_invalid',
        message:
          resolution.kind === 'error'
            ? resolution.message
            : 'Sample input does not resolve this mapping',
      });
  }
}

function validateMappedInput(
  definition: PreviewNodeDefinition,
  resolvedInput: JsonValue,
  config: ReturnType<typeof validateNodeSetup>,
  issues: NodeValidationIssue[],
): void {
  const parsedInput = definition.inputSchema.safeParse(resolvedInput);
  const problems =
    parsedInput.success && config.success
      ? (definition.inputIssuesForConfig?.(config.data, parsedInput.data) ?? [])
      : (parsedInput.error?.issues ?? []);
  for (const problem of problems)
    issue(issues, {
      path: zodPath('$.resolvedInput', problem.path),
      code: 'node.input_invalid',
      message: problem.message,
    });
}
