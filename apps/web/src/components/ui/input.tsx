import { SearchIcon } from 'lucide-react';
import { Input as InputPrimitive } from '@base-ui/react/input';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/class-names';
import { SearchShortcutHint } from './kbd';

const inputVariants = cva(
  'recessed-control h-8.5 max-sm:min-h-[var(--control-min-size,2.75rem)] w-full pointer-coarse:min-h-10 min-w-0 rounded-md border px-3 py-1.5 sm:text-sm file:mr-3 file:border-0 file:bg-transparent file:font-medium file:text-foreground',
  {
    variants: {
      typography: {
        normal: 'text-base',
        mono: 'font-mono text-base',
        'compact-mono': 'font-mono text-label',
      },
    },
    defaultVariants: { typography: 'normal' },
  },
);

export function Input({
  className,
  typography,
  ...props
}: InputPrimitive.Props & VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(inputVariants({ typography }), className)}
      {...props}
    />
  );
}

export function SearchInput({
  className,
  shortcut,
  ...props
}: Omit<InputPrimitive.Props, 'type'> & Readonly<{ shortcut?: string }>) {
  return (
    <div data-slot="search-input" className={cn('relative min-w-0', className)}>
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 z-1 size-4 -translate-y-1/2 text-subtle-foreground"
      />
      <Input
        type="search"
        className={cn('pl-9', shortcut && 'peer sm:placeholder-shown:pr-10')}
        aria-keyshortcuts={shortcut}
        {...props}
      />
      {shortcut ? <SearchShortcutHint>{shortcut}</SearchShortcutHint> : null}
    </div>
  );
}
