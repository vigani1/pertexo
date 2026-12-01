export function RunDayCount({
  detail: { runs, failed },
}: Readonly<{
  detail: Readonly<{ runs: number; failed: number }>;
}>) {
  return (
    <span
      aria-hidden="true"
      className="flex items-center gap-1 font-mono text-caption text-subtle-foreground"
    >
      {runs === 0 ? null : <span className="size-1 rounded-full bg-current" />}
      {failed === 0 ? null : <span className="text-destructive">×</span>}
    </span>
  );
}
