import type { DataTableDefinition } from '@pertexo/contracts';
import type { DataTableQuery } from '@pertexo/node-sdk';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FORMAT_LOCALE } from '@/lib/format/locale';
import { pluralWord } from '@/lib/format/count';

export function RowsPager({
  table,
  query,
  shown,
  pending,
  updating,
  hasMore,
  onPrevious,
  onNext,
}: Readonly<{
  table: DataTableDefinition;
  query: DataTableQuery;
  shown: number;
  pending: boolean;
  updating: boolean;
  hasMore: boolean;
  onPrevious: () => void;
  onNext: () => void;
}>) {
  let count = `${table.rowCount.toLocaleString(FORMAT_LOCALE)} ${pluralWord(table.rowCount, 'row')} total`;
  if (query.filters.length > 0) count = '0 matching rows';
  if (shown > 0) {
    const range = `Rows ${String(query.offset + 1)}–${String(query.offset + shown)}`;
    count =
      query.filters.length === 0
        ? `${range} of ${table.rowCount.toLocaleString(FORMAT_LOCALE)}`
        : `${range} · filtered`;
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2 text-xs text-muted-foreground">
      <p className="font-mono tabular-nums" aria-live="polite">
        {updating ? 'Updating rows…' : count}
      </p>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Previous rows"
          disabled={query.offset === 0 || pending || updating}
          onClick={onPrevious}
        >
          <ChevronLeftIcon aria-hidden="true" />
          <span aria-hidden="true" className="hidden sm:inline">
            Previous
          </span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Next rows"
          disabled={!hasMore || pending || updating}
          onClick={onNext}
        >
          <span aria-hidden="true" className="hidden sm:inline">
            Next
          </span>
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
