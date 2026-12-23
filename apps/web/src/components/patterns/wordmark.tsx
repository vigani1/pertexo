import { cn } from '@/lib/class-names';

/**
 * "Pertexo." with the lavender dot: `stage` where it stands alone in a
 * screen's corner, `header` in a page's own header row.
 */
export function Wordmark({
  size = 'stage',
}: Readonly<{ size?: 'stage' | 'header' }>) {
  return (
    <span
      translate="no"
      className={cn(
        'font-display leading-none [--display-optical-size:26] [--display-width:80%]',
        size === 'stage' ? 'text-wordmark-lg' : 'text-wordmark',
      )}
    >
      Pertexo<span className="text-secondary">.</span>
    </span>
  );
}
