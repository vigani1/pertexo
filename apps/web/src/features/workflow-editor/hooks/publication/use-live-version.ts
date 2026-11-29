import type {
  WorkflowGraphContract,
  WorkflowSummary,
} from '@pertexo/contracts';
import { useQuery } from '@tanstack/react-query';
import { EMPTY_WORKFLOW_GRAPH } from '@pertexo/workflow-model';
import { diffWorkflowGraphs } from '@/features/workflow-drafts/public';
import type { ApiClient } from '@/lib/api/client';
import { shownData } from '@/lib/api/error-copy';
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
