import { FORMAT_LOCALE } from '@/lib/format/locale';

export function RunDayCount({
  detail: { runs, failed },
  display = 'count',
}: Readonly<{
  detail: Readonly<{ runs: number; failed: number }>;
  display?: 'count' | 'activity';
}>) {
  let activity;
  if (display === 'count') activity = runs.toLocaleString(FORMAT_LOCALE);
  else if (runs > 0)
    activity = <span className="size-1 rounded-full bg-current" />;
  return (
    <span
      aria-hidden="true"
      className="flex items-center gap-1 font-mono text-caption text-subtle-foreground"
    >
      {activity}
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
