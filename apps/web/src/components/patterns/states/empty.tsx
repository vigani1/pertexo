import type { ComponentProps } from 'react';
import { cn } from '@/lib/class-names';

// The one look for a place with nothing in it: centred where the content
// would be. Compose Empty with EmptyMedia (one icon), a title, a sentence
// and EmptyActions that name the next step.
export function Empty({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty"
      className={cn(
        'mx-auto flex w-full flex-col items-center gap-2 py-14 text-center sm:py-20',
        className,
      )}
      {...props}
    />
  );
}

export function EmptyMedia({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty-media"
      className={cn(
        'mb-3 flex size-12 items-center justify-center rounded-xl border border-border bg-select text-muted-foreground [&_svg]:size-5',
        className,
      )}
      {...props}
    />
  );
}

export function EmptyTitle({ className, ...props }: ComponentProps<'h2'>) {
  return (
    <h2
      data-slot="empty-title"
      className={cn('font-heading text-xl font-semibold', className)}
      {...props}
    />
  );
}

export function EmptyDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="empty-description"
      className={cn(
        'max-w-md text-sm leading-relaxed text-balance text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export function EmptyActions({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty-actions"
      className={cn(
        'mt-4 flex flex-wrap items-center justify-center gap-2',
        className,
      )}
      {...props}
    />
  );
}
