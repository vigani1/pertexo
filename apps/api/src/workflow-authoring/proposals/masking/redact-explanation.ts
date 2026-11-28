import { redactText } from '@pertexo/secrets/server';
import { isRecord, type WorkflowGraph } from '@pertexo/workflow-model';

const SAFE_EXPLANATION = 'Review the proposed workflow changes.';

export function redactProposalExplanation(
  explanation: string,
  ...graphs: readonly WorkflowGraph[]
): string {
  const values = new Set<string>();
  for (const graph of graphs) collectSettings(graph);

  return redactText(explanation, [...values]) === explanation
    ? explanation
    : SAFE_EXPLANATION;

  function collectSettings(graph: WorkflowGraph) {
    collectValue(graph.settings);
    for (const node of graph.nodes) {
      collectValue(node.config);
      collectValue(node.inputMappings);
      collectValue(node.connectionRefs);
      if (node.structured !== undefined) collectSettings(node.structured.body);
    }
  }

  function collectValue(value: unknown) {
    if (Array.isArray(value)) {
      for (const item of value as readonly unknown[]) collectValue(item);
    } else if (isRecord(value)) {
      for (const [key, field] of Object.entries(value)) {
        collectValue(key);
        collectValue(field);
      }
    } else if (
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      values.add(String(value));
    } else if (
      typeof value === 'string' &&
      value.length <= explanation.length
    ) {
      values.add(value);
    }
  }
}
