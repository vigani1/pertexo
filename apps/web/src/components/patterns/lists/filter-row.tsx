import type { ComponentProps } from 'react';
import { cn } from '@/lib/class-names';

export function FilterRow({
  className,
  narrow = 'wrap',
  ...props
}: ComponentProps<'div'> & Readonly<{ narrow?: 'wrap' | 'two-columns' }>) {
  return (
    <div
      className={cn(
        'min-w-0 items-center gap-2',
        narrow === 'two-columns'
          ? // A set of choices or a search takes a whole line on a phone.
            'grid grid-cols-2 max-sm:[&>[data-slot=toggle-group]:has(>:nth-child(3))]:col-span-full max-sm:[&>[role=combobox]]:w-full sm:flex sm:flex-wrap'
          : 'flex flex-wrap',
        className,
      )}
      {...props}
    />
  );
}
