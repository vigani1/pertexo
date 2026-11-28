import { FORMAT_LOCALE } from '@/lib/format/locale';

export function RunDayCount({
  detail: { runs, failed },
  display = 'count',
}: Readonly<{
  detail: Readonly<{ runs: number; failed: number }>;
  display?: 'count' | 'activity';
}>) {
  return (
    <span
      aria-hidden="true"
      className="flex items-center gap-1 font-mono text-caption text-subtle-foreground"
    >
      {display === 'activity' ? (
        runs === 0 ? null : (
          <span className="size-1 rounded-full bg-current" />
        )
      ) : (
        runs.toLocaleString(FORMAT_LOCALE)
      )}
      {failed === 0 ? null : (
        <span className="text-destructive">
          {display === 'activity'
            ? '×'
            : `· ${failed.toLocaleString(FORMAT_LOCALE)}`}
        </span>
      )}
    </span>
  );
}
