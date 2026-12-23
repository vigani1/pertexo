import { cn } from '@/lib/class-names';
import { Skeleton } from '@/components/ui/skeleton';

const LINE_WIDTHS = ['w-80', 'w-52', 'w-96', 'w-64'] as const;

/**
 * Text or data loading as lines of resting text, announced once with `label`.
 * Use it where the content has no row shape: values, previews, timestamps.
 */
export function SkeletonLines({
  label,
  lines = 3,
  divided = false,
  className,
}: Readonly<{
  label: string;
  lines?: number;
  divided?: boolean;
  className?: string;
}>) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        'flex flex-col gap-3 py-1.5',
        divided && 'border-t border-surface-ink/6',
        className,
      )}
    >
      {LINE_WIDTHS.slice(0, lines).map((width) => (
        <Skeleton key={width} className={cn('h-3 max-w-full', width)} />
      ))}
    </div>
  );
}

/**
 * A list loading in the shape of its rows (a mark, a name over a detail and
 * a value at the edge), announced once with `label`, e.g. "Loading members".
 */
export function SkeletonRows({
  label,
  rows = 3,
  mark = 'tile',
}: Readonly<{
  label: string;
  rows?: number;
  /** People lists show round avatars; everything else square tiles. */
  mark?: 'tile' | 'avatar';
}>) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-6 py-3">
      {LINE_WIDTHS.slice(0, rows).map((width) => (
        <div
          key={width}
          className="grid grid-cols-[2rem_minmax(0,1fr)_4rem] items-center gap-4"
        >
          <Skeleton
            shape={mark === 'avatar' ? 'round' : 'control'}
            className="size-8"
          />
          <div className="flex min-w-0 flex-col gap-2">
            <Skeleton className={cn('h-3 max-w-full', width)} />
            <Skeleton className="h-2.5 w-40 max-w-full" />
          </div>
          <Skeleton className="h-2.5" />
        </div>
      ))}
    </div>
  );
}
