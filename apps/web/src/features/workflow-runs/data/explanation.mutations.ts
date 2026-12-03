import {
  explainFailedRunResultSchema,
  explanationDisclosureSchema,
} from '@pertexo/contracts';
import { useMutation } from '@tanstack/react-query';
import type { ApiClient } from '@/lib/api/client';

export function useRunExplanation(
  apiClient: ApiClient,
  workspaceId: string,
  runId: string,
) {
  const path =
    `/v1/workspaces/${encodeURIComponent(workspaceId)}/runs/${encodeURIComponent(runId)}/explanation` as const;
  // react-doctor-disable-next-line react-doctor/query-mutation-missing-invalidation -- The panel consumes this on-demand disclosure directly.
  const disclosure = useMutation({
    mutationFn: () =>
      apiClient.request({
        path,
        response: {
          kind: 'json',
          decode: (value) => explanationDisclosureSchema.parse(value),
        },
      }),
  });
  // react-doctor-disable-next-line react-doctor/query-mutation-missing-invalidation -- The report is consumed by the panel. The stored run is unchanged.
  const explanation = useMutation({
    mutationFn: (confirmation: string) =>
      apiClient.request({
        path,
        method: 'POST',
        body: { confirmation },
        response: {
          kind: 'json',
          decode: (value) => explainFailedRunResultSchema.parse(value),
        },
      }),
  });
  return { disclosure, explanation };
}
