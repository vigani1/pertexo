import type { DataTablesResponse } from '@pertexo/contracts';

export function isEmptyTableCollection(
  data: Pick<DataTablesResponse, 'tables' | 'unavailableTables'> | undefined,
) {
  return (
    data?.tables.length === 0 && (data.unavailableTables?.length ?? 0) === 0
  );
}
