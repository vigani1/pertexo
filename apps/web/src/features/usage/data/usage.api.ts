import {
  usageCapacityResponseSchema,
  usageTrendsResponseSchema,
  type UsageTrendsQuery,
} from '@pertexo/contracts';
import type { ApiClient } from '@/lib/api/client';

export function getUsageCapacity(
  apiClient: ApiClient,
  workspaceId: string,
  signal: AbortSignal,
) {
  return apiClient.request({
    path: `/v1/workspaces/${encodeURIComponent(workspaceId)}/usage-capacity`,
    signal,
    response: {
      kind: 'json',
      decode: (value) => usageCapacityResponseSchema.parse(value),
    },
  });
}

export function getUsageTrends(
  apiClient: ApiClient,
  workspaceId: string,
  query: UsageTrendsQuery,
  signal: AbortSignal,
) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query))
    if (value !== undefined) params.set(name, value);
  return apiClient.request({
    path: `/v1/workspaces/${encodeURIComponent(workspaceId)}/usage-trends?${params.toString()}`,
    signal,
    response: {
      kind: 'json',
      decode: (value) => usageTrendsResponseSchema.parse(value),
    },
  });
}
