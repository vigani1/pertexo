import type {
  WorkflowGraphContract,
  WorkflowNodeRunSummary,
} from '@pertexo/contracts';
import { WORKFLOW_FAILURE_PORT } from '@pertexo/workflow-model';

type Edge = WorkflowGraphContract['edges'][number];
type StepRun = Readonly<{
  nodeId: string;
  status: WorkflowNodeRunSummary['status'] | 'not_started';
  invocationKey?: string | undefined;
  startedAt?: string | null | undefined;
  completedAt?: string | null | undefined;
  failureHandling?: WorkflowNodeRunSummary['failureHandling'];
  reused?: WorkflowNodeRunSummary['reused'];
}>;

export type RunLinkState = 'taken' | 'live';

export function runLinkKey({ source, target }: Edge): string {
  return JSON.stringify([
    source.nodeId,
    source.port,
    target.nodeId,
    target.port,
  ]);
}

export const runLinkLabels: Readonly<Record<RunLinkState, string>> = {
  taken: 'route taken',
  live: 'live route',
};

/**
 * A reached step only identifies its inbound link when the snapshot leaves
 * one eligible predecessor. A recorded failure-handler entry is explicit.
 * Converging branches and repeated invocations can leave several possibilities.
 */
export function observedRunLinks(
  edges: readonly Edge[],
  steps: readonly StepRun[],
  live: boolean,
): ReadonlyMap<string, RunLinkState> {
  const runsByNode = new Map<string, StepRun[]>();
  for (const step of steps) {
    const runs = runsByNode.get(step.nodeId) ?? [];
    runs.push(step);
    runsByNode.set(step.nodeId, runs);
  }
  const incoming = new Map<string, Edge[]>();
  for (const edge of edges) {
    const links = incoming.get(edge.target.nodeId) ?? [];
    links.push(edge);
    incoming.set(edge.target.nodeId, links);
  }

  const states = new Map<string, RunLinkState>();
  for (const [nodeId, links] of incoming) {
    const targets = runsByNode.get(nodeId);
    const target = targets?.[0];
    if (targets?.length !== 1 || target === undefined || !receivedInput(target))
      continue;
    const received = inputLink(links, target, runsByNode);
    if (received !== undefined)
      states.set(
        runLinkKey(received),
        live && target.status === 'running' ? 'live' : 'taken',
      );
  }
  return states;
}

function receivedInput(target: StepRun): boolean {
  if (target.reused !== undefined || target.status === 'skipped') return false;
  return (
    target.status === 'ready' ||
    target.status === 'running' ||
    target.status === 'waiting' ||
    target.status === 'succeeded' ||
    target.startedAt != null
  );
}

function inputLink(
  links: readonly Edge[],
  target: StepRun,
  runsByNode: ReadonlyMap<string, readonly StepRun[]>,
): Edge | undefined {
  const failures = links.filter(
    ({ source }) =>
      source.port === WORKFLOW_FAILURE_PORT &&
      target.invocationKey !== undefined &&
      runsByNode
        .get(source.nodeId)
        ?.some(
          (run) =>
            run.failureHandling?.entryInvocationKey === target.invocationKey,
        ),
  );
  if (failures.length > 0)
    return failures.length === 1 ? failures[0] : undefined;

  const eligible = links.filter(
    ({ source }) =>
      source.port !== WORKFLOW_FAILURE_PORT &&
      runsByNode
        .get(source.nodeId)
        ?.some((run) => couldHaveSupplied(run, target)),
  );
  const [only] = eligible;
  return eligible.length === 1 &&
    only !== undefined &&
    runsByNode.get(only.source.nodeId)?.length === 1
    ? only
    : undefined;
}

function couldHaveSupplied(source: StepRun, target: StepRun): boolean {
  return (
    source.status === 'succeeded' &&
    source.failureHandling === undefined &&
    (source.completedAt == null ||
      target.startedAt == null ||
      Date.parse(source.completedAt) <= Date.parse(target.startedAt))
  );
}
