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

export function useLiveVersion({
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
  const published = shownData(version);
  const baseline =
    workflow?.publishedVersionId === null
      ? EMPTY_WORKFLOW_GRAPH
      : published?.graph;
  const changes =
    baseline === undefined || graph === undefined
      ? undefined
      : diffWorkflowGraphs(baseline, graph).total;
  return { published, changes };
}

export function LiveVersion({
  workflow,
  versionNumber,
}: Readonly<{
  workflow: WorkflowSummary | undefined;
  versionNumber: number | undefined;
}>) {
  if (workflow?.lifecycleStatus !== 'active' || versionNumber === undefined)
    return null;
  const { tone } = describeWorkflowState(workflow);
  return (
    <span className={cn('sm:-ml-1.5', statusToneText[tone])}>
      v{versionNumber}
    </span>
  );
}

export function UnpublishedChangeCount({
  changes,
}: Readonly<{ changes: number | undefined }>) {
  if (changes === undefined) return null;
  return (
    <span className="shrink-0 whitespace-nowrap">
      <span aria-hidden="true" className="sm:hidden">
        {formatCount(changes, 'change')}
      </span>
      <span className="max-sm:sr-only">
        {formatCount(changes, 'unpublished change')}
      </span>
    </span>
  );
}
