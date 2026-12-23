import type { ComponentProps, ReactNode } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/class-names';

/** The browser's own list behind the same face as the shared select. */
export function NativeSelect({
  className,
  icon,
  ...props
}: ComponentProps<'select'> & Readonly<{ icon?: ReactNode }>) {
  return (
    <div className={cn('relative min-w-0', className)}>
      {icon === undefined ? null : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4"
        >
          {icon}
        </span>
      )}
      <select
        className={cn(
          'h-8.5 w-full min-w-0 appearance-none truncate rounded-md border border-border bg-select-raised pr-9 pl-3 text-label font-medium transition-colors outline-none hover:bg-select-strong focus-ring disabled:opacity-50 aria-invalid:border-destructive aria-invalid:bg-fail-soft pointer-coarse:min-h-10 max-sm:min-h-[var(--control-min-size,2.75rem)]',
          icon !== undefined && 'pl-9',
        )}
        {...props}
      />
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle-foreground"
      />
    </div>
  );
}
