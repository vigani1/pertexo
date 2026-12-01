import type {
  WorkflowNodeRunSummary,
  WorkflowRunSummary,
} from '@pertexo/contracts';
import { formatDurationMs } from '@/lib/format/time';
import { formatAiStepUsage } from '@/lib/format/ai-usage';
import { formatCount } from '@/lib/format/count';
import { findStep, indexGraph, type GraphLevel } from '../graph/scopes';
import {
  observedRunLinks,
  runLinkKey,
  type RunLinkState,
} from '@/features/workflow-runs/public';
import { stepTitle } from '../graph/step-title';

type NodeRun = WorkflowNodeRunSummary;

/**
 * What a step did in the workflow's last run, in the few words the canvas
 * writes under it: a duration, an error code and its tries, or that the
 * run never reached it.
 */
export type StepRunResult =
  | Readonly<{
      kind: 'ran';
      status: NodeRun['status'];
      detail: string | null;
      aiUsage?: string;
    }>
  | Readonly<{
      kind: 'failed';
      status: Extract<NodeRun['status'], 'failed' | 'timed_out'>;
      code: string | null;
      tries: string | null;
      aiUsage?: string;
    }>
  | Readonly<{ kind: 'not-taken' }>;

/** The results and observed links the canvas can show for this run. */
export type LastRunOverlay = Readonly<{
  run: WorkflowRunSummary;
  results: ReadonlyMap<string, StepRunResult>;
  nodeRuns: ReadonlyMap<string, NodeRun>;
  currentSteps: readonly Readonly<{
    nodeId: string;
    title: string;
    ordinal: number | null;
  }>[];
  links: ReadonlyMap<string, RunLinkState>;
}>;

const CURRENT: ReadonlySet<NodeRun['status']> = new Set([
  'running',
  'ready',
  'waiting',
]);

/**
 * Reads a run's steps onto the workflow's own steps. A step that ran more
 * than once (a retry from a step, a loop) shows its latest invocation. Once
 * the run is over, a step it never reached says so; while it runs, those
 * steps simply wait.
 */
export function lastRunOverlay(
  level: GraphLevel,
  run: WorkflowRunSummary,
  nodeRuns: readonly NodeRun[],
  {
    finished,
    graph: executedGraph,
  }: Readonly<{ finished: boolean; graph?: GraphLevel | undefined }>,
): LastRunOverlay {
  const steps = nodeRuns.filter((nodeRun) => nodeRun.agentChild !== true);
  const latest = new Map<string, NodeRun>();
  for (const nodeRun of steps) {
    const known = latest.get(nodeRun.nodeId);
    if (known === undefined || startOf(nodeRun) >= startOf(known))
      latest.set(nodeRun.nodeId, nodeRun);
  }
  const draft = indexGraph(level);
  const results = new Map<string, StepRunResult>();
  for (const { item: node } of draft.nodes.values()) {
    const nodeRun = latest.get(node.id);
    if (nodeRun !== undefined) results.set(node.id, stepResult(nodeRun));
    else if (finished) results.set(node.id, { kind: 'not-taken' });
  }
  const current = finished
    ? []
    : [...latest.values()].filter((step) => CURRENT.has(step.status));
  const started = steps
    .filter(({ startedAt }) => startedAt !== null)
    .sort((left, right) => startOf(left) - startOf(right));
  const ordinals = new Map(started.map(({ id }, index) => [id, index + 1]));
  const currentSteps = current.flatMap((run) => {
    const step = findStep(level, run.nodeId);
    return step === undefined
      ? []
      : [
          {
            nodeId: run.nodeId,
            title: stepTitle(step),
            ordinal: ordinals.get(run.id) ?? null,
          },
        ];
  });
  const executedEdges =
    executedGraph === undefined
      ? []
      : [...indexGraph(executedGraph).edges.values()].map(({ item }) => item);
  const observed = observedRunLinks(executedEdges, steps, !finished);
  const links = new Map<string, RunLinkState>();
  for (const { item: edge } of draft.edges.values()) {
    const key = runLinkKey(edge);
    const state = observed.get(key);
    if (state !== undefined) links.set(key, state);
  }
  return {
    run,
    results,
    nodeRuns: latest,
    currentSteps,
    links,
  };
}

function stepResult(nodeRun: NodeRun): StepRunResult {
  const usage =
    nodeRun.aiUsage === undefined
      ? {}
      : { aiUsage: formatAiStepUsage(nodeRun.aiUsage) };
  const tries =
    nodeRun.currentAttemptNumber > 1
      ? formatCount(nodeRun.currentAttemptNumber, 'try', 'tries')
      : null;
  if (nodeRun.status === 'failed' || nodeRun.status === 'timed_out')
    return {
      kind: 'failed',
      status: nodeRun.status,
      code: nodeRun.safeErrorCode ?? null,
      tries,
      ...usage,
    };
  const took =
    nodeRun.startedAt === null || nodeRun.completedAt === null
      ? null
      : formatDurationMs(
          Date.parse(nodeRun.completedAt) - Date.parse(nodeRun.startedAt),
        );
  return { kind: 'ran', status: nodeRun.status, detail: took, ...usage };
}

function startOf(nodeRun: NodeRun): number {
  return nodeRun.startedAt === null ? 0 : Date.parse(nodeRun.startedAt);
}
