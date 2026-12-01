import type { WorkflowGraphContract } from '@pertexo/contracts';
import { TIMED_OUT_PORT, WORKFLOW_FAILURE_PORT } from '@pertexo/workflow-model';
import {
  observedRunLinks,
  runLinkKey,
  runLinkLabels,
  type RunLinkState,
} from './run-links';
import type { StatusTone } from '@/components/patterns/status/status-mark';
import type { RunTimelineRow, RunTimelineStepStatus } from './runs';
import {
  describeStep,
  portName,
  type DescribeStep,
} from '@/features/catalog/public';

export type GraphStepStatus = RunTimelineStepStatus;

export type GraphStep = Readonly<{
  id: string;
  position: Readonly<{ x: number; y: number }>;
  label: string;
  kind: string;
  status: GraphStepStatus;
  tone: StatusTone;
  statusLabel: string;
  invocations: number;
  inputs: readonly string[];
  outputs: readonly string[];
}>;

export type GraphLink = Readonly<{
  id: string;
  source: string;
  sourceHandle: string;
  target: string;
  targetHandle: string;
  label: string;
  execution: RunLinkState | undefined;
  /** The branch this connection leaves from ("true", "Branch 2"), if any. */
  branch?: string;
  failure: boolean;
  /** The path an Approval or Request input takes when nobody responds. */
  timedOut: boolean;
}>;

// When one step ran several times, the map shows the most telling status.
const statusPriority: Readonly<Record<GraphStepStatus, number>> = {
  not_started: 0,
  pending: 1,
  skipped: 2,
  succeeded: 3,
  canceled: 4,
  timed_out: 5,
  failed: 6,
  outcome_unknown: 7,
  ready: 8,
  waiting: 9,
  running: 10,
};

interface Ports {
  inputs: Set<string>;
  outputs: Set<string>;
}

function collectPorts(graph: WorkflowGraphContract): Map<string, Ports> {
  const ports = new Map<string, Ports>();
  const portsFor = (nodeId: string) => {
    const known = ports.get(nodeId);
    if (known !== undefined) return known;
    const created = { inputs: new Set<string>(), outputs: new Set<string>() };
    ports.set(nodeId, created);
    return created;
  };
  for (const edge of graph.edges) {
    portsFor(edge.source.nodeId).outputs.add(edge.source.port);
    portsFor(edge.target.nodeId).inputs.add(edge.target.port);
  }
  return ports;
}

function strongestRow(
  rows: readonly RunTimelineRow[],
): RunTimelineRow | undefined {
  let strongest: RunTimelineRow | undefined;
  for (const row of rows)
    if (
      strongest === undefined ||
      statusPriority[row.status] > statusPriority[strongest.status]
    )
      strongest = row;
  return strongest;
}

/** Nodes and edges of the version, coloured by what happened in this run. */
export function projectRunGraph(
  graph: WorkflowGraphContract,
  rows: readonly RunTimelineRow[],
  describe: DescribeStep = describeStep,
  live = false,
): Readonly<{ nodes: readonly GraphStep[]; edges: readonly GraphLink[] }> {
  const rowsByNode = new Map<string, RunTimelineRow[]>();
  for (const row of rows)
    rowsByNode.set(row.nodeId, [...(rowsByNode.get(row.nodeId) ?? []), row]);
  const ports = collectPorts(graph);
  const nodes = graph.nodes.map((node): GraphStep => {
    const invocations = (rowsByNode.get(node.id) ?? []).filter(
      (row) => row.status !== 'not_started',
    );
    const strongest = strongestRow(rowsByNode.get(node.id) ?? []);
    const status = strongest?.status ?? 'not_started';
    const tone = strongest?.tone ?? 'neutral';
    const kind = describe(node.definition).name;
    const custom = node.label?.trim();
    const nodePorts = ports.get(node.id);
    return {
      id: node.id,
      position: node.position,
      label: custom === undefined || custom === '' ? kind : custom,
      kind: `${kind} · v${String(node.definition.version)}`,
      status,
      tone,
      statusLabel: strongest?.statusLabel ?? 'Not started',
      invocations: invocations.length,
      inputs: nodePorts === undefined ? [] : [...nodePorts.inputs],
      outputs: nodePorts === undefined ? [] : [...nodePorts.outputs],
    };
  });
  const observed = observedRunLinks(graph.edges, rows, live);
  const labels = new Map(nodes.map(({ id, label }) => [id, label]));
  const edges = graph.edges.map((edge): GraphLink => {
    const execution = observed.get(runLinkKey(edge));
    const branch =
      edge.source.port === 'out' ? undefined : portName(edge.source.port);
    const source = labels.get(edge.source.nodeId) ?? 'a step';
    const target = labels.get(edge.target.nodeId) ?? 'a step';
    const branchLabel = branch === undefined ? '' : ` (${branch})`;
    const routeLabel =
      execution === undefined ? '' : `, ${runLinkLabels[execution]}`;
    return {
      id: edge.id,
      source: edge.source.nodeId,
      sourceHandle: edge.source.port,
      target: edge.target.nodeId,
      targetHandle: edge.target.port,
      label: `Link from ${source}${branchLabel} to ${target}${routeLabel}`,
      execution,
      ...(branch === undefined ? {} : { branch }),
      failure: edge.source.port === WORKFLOW_FAILURE_PORT,
      timedOut: edge.source.port === TIMED_OUT_PORT,
    };
  });
  return { nodes, edges };
}
