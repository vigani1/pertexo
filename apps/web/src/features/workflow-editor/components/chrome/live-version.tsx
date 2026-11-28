import type {
  WorkflowGraphContract,
  WorkflowSummary,
} from '@pertexo/contracts';
import { useQuery } from '@tanstack/react-query';
import { EMPTY_WORKFLOW_GRAPH } from '@pertexo/workflow-model';
import { diffWorkflowGraphs } from '@/features/workflow-drafts/public';
import { formatCount } from '@/lib/format/count';
import { shownData } from '@/lib/api/error-copy';
import { statusToneText } from '@/components/patterns/status/status-tone';
import { describeWorkflowState } from '@/features/workflows/public';
import type { ApiClient } from '@/lib/api/client';
import { cn } from '@/lib/class-names';
import { liveVersionQueryOptions } from '../../data/workflow-editor.queries';

/** The live version and how far Build has diverged from it. */
export function LiveVersion({
  apiClient,
  userId,
  workspaceId,
  workflow,
  graph,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  workflow: WorkflowSummary | undefined;
  graph: WorkflowGraphContract | undefined;
}>) {
  const versionId = workflow?.publishedVersionId ?? null;
  const version = useQuery({
    ...liveVersionQueryOptions({
      apiClient,
      userId,
      workspaceId,
      workflowId: workflow?.id ?? '',
      versionId: versionId ?? '',
    }),
    enabled: versionId !== null,
  });
  if (workflow === undefined) return null;
  const published = shownData(version);
  const baseline =
    workflow.publishedVersionId === null
      ? EMPTY_WORKFLOW_GRAPH
      : published?.graph;
  const changes =
    baseline === undefined || graph === undefined
      ? undefined
      : diffWorkflowGraphs(baseline, graph).total;
  const { tone } = describeWorkflowState(workflow);
  return (
    <>
      {workflow.lifecycleStatus !== 'active' ||
      published === undefined ? null : (
        <span className={cn('sm:-ml-1.5', statusToneText[tone])}>
          v{published.versionNumber}
        </span>
      )}
      {changes === undefined ? null : (
        <span className="min-w-0 truncate text-meta text-subtle-foreground max-sm:order-last max-sm:basis-full">
          <span aria-hidden="true" className="sm:hidden">
            {formatCount(changes, 'change')}
          </span>
          <span className="max-sm:sr-only">
            {formatCount(changes, 'unpublished change')}
          </span>
        </span>
      )}
    </>
  );
}
