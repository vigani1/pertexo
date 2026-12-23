import { QUERY_FRESHNESS, QUERY_RETENTION } from '@/lib/api/query-timings';
import { previousResults } from '@/lib/api/previous-results';
import { queryOptions } from '@tanstack/react-query';
import type { DataTableQuery } from '@pertexo/node-sdk';
import { readTables, readRows, type TableScope } from './tables.api';
export const tableKeys = {
  scope: (scope: TableScope) =>
    [
      'identity',
      scope.userId,
      'workspace',
      scope.workspaceId,
      'data-tables',
    ] as const,
};
export function tablesQuery(scope: TableScope) {
  return queryOptions({
    queryKey: [...tableKeys.scope(scope), 'list'],
    queryFn: ({ signal }) => readTables(scope, signal),
    staleTime: QUERY_FRESHNESS.working,
    gcTime: QUERY_RETENTION.none,
    retry: false,
  });
}
export function tableRowsQuery(
  scope: TableScope,
  tableId: string,
  query: DataTableQuery,
) {
  const rowsScope = [...tableKeys.scope(scope), tableId, 'rows'] as const;
  return queryOptions({
    queryKey: [...rowsScope, query],
    queryFn: ({ signal }) => readRows(scope, tableId, query, signal),
    placeholderData: previousResults(rowsScope),
    staleTime: QUERY_FRESHNESS.none,
    gcTime: QUERY_RETENTION.none,
    retry: false,
  });
}
