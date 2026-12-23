import type { WorkflowGraphContract } from '@pertexo/contracts';

export type EmptyDraftHint = Readonly<{
  /** What to do, for the Publish tooltip. */
  label: string;
  /** What is missing, short enough for the issues button. */
  missing: string;
  detail: string;
}>;

/**
 * What an empty draft needs before there's anything to check or publish.
 * This is only earlier feedback: once the draft has steps, the server's
 * validation decides whether it can be published.
 */
export function emptyDraftHint({
  graph,
  triggersAvailable,
}: Readonly<{ graph: WorkflowGraphContract; triggersAvailable: boolean }>):
  EmptyDraftHint | undefined {
  if (graph.nodes.length > 0) return undefined;
  return triggersAvailable
    ? {
        label: 'Add a trigger to start',
        missing: 'No trigger yet',
        detail:
          'This draft has no steps yet, so there’s nothing to check or publish. Start with a trigger: it decides when the workflow runs.',
      }
    : {
        label: 'Add a step to start',
        missing: 'No steps yet',
        detail:
          'This draft has no steps yet, so there’s nothing to check or publish. No triggers are enabled in this environment, so start with one of the available steps.',
      };
}
