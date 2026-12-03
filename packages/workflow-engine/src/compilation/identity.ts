import {
  workflowExecutableChecksumSchema,
  workflowExecutionValues,
  valueSourceExecutionIdentity,
} from '@pertexo/workflow-model';
import type { WorkflowExecutable } from './workflow-executable.js';
import { digest } from './executable-digest.js';

export function computeWorkflowExecutableChecksum(
  envelope: WorkflowExecutable,
): `wf:sha256:v2:${string}` {
  return `wf:sha256:v2:${digest('pertexo.workflow-executable.v2', {
    runtimePolicies: envelope.runtimePolicies,
    graph: orderedGraph(envelope.graph),
  })}`;
}

export function verifiedWorkflowExecutableChecksum(
  envelope: WorkflowExecutable,
  checksum: unknown,
): `wf:sha256:v2:${string}` | undefined {
  const parsed = workflowExecutableChecksumSchema.safeParse(checksum);
  if (!parsed.success) return undefined;
  const expected = computeWorkflowExecutableChecksum(envelope);
  return expected === parsed.data ? expected : undefined;
}

function orderedGraph(graph: WorkflowExecutable['graph']): unknown {
  return {
    ...graph,
    ...(graph.callable === undefined
      ? {}
      : {
          callable: {
            ...graph.callable,
            result: valueSourceExecutionIdentity(graph.callable.result),
          },
        }),
    nodes: graph.nodes.map((node) => ({
      ...node,
      ...workflowExecutionValues(node),
      ...(node.structured === undefined
        ? {}
        : {
            structured: {
              ...node.structured,
              body: orderedGraph(node.structured.body),
            },
          }),
    })),
  };
}
