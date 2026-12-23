import type { ComponentProps } from 'react';
import { cn } from '@/lib/class-names';

// Full-screen or in-shell state for missing, forbidden and failed screens.
// Compose: SystemState > SystemStateArt, SystemStateTitle,
// SystemStateDescription, SystemStateActions. It is always centred in the
// space it replaces, with one piece of art: the Core, or one icon.
export function SystemState({
  className,
  ...props
}: ComponentProps<'section'>) {
  return (
    <section
      data-slot="system-state"
      className={cn(
        'mx-auto flex w-full max-w-xl flex-col items-center gap-4 py-16 text-center',
        className,
      )}
      {...props}
    />
  );
}

export function SystemStateArt({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="system-state-art"
      className={cn(
        // The art sits on the page itself, never in a frame of its own.
        'mb-2 flex items-center justify-center',
        className,
      )}
      {...props}
    />
  );
}

export function SystemStateTitle({
  className,
  ...props
}: ComponentProps<'h1'>) {
  return (
    <h1
      data-slot="system-state-title"
      className={cn(
        'font-display text-4xl leading-none sm:text-hero',
        className,
      )}
      {...props}
    />
  );
}

export function SystemStateDescription({
  className,
  ...props
}: ComponentProps<'p'>) {
  return (
    <p
      data-slot="system-state-description"
      className={cn(
        'max-w-md leading-relaxed text-balance text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export function SystemStateActions({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="system-state-actions"
      className={cn(
        'mt-3 flex flex-wrap items-center justify-center gap-2',
        className,
      )}
      {...props}
    />
  );
}
