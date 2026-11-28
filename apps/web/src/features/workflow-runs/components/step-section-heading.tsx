import { cn } from '@/lib/class-names';
import { InfoIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';

/**
 * A small (i) beside a term that explains it. A popover rather than a
 * tooltip, so a tap on a phone and the keyboard open it too.
 */
function InfoHint({
  title,
  children,
  className,
}: Readonly<{ title: string; children: ReactNode; className?: string }>) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="quiet"
            size="icon-xs"
            aria-label={`About ${title}`}
            className={className}
          />
        }
      >
        <InfoIcon aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <PopoverTitle compact>{title}</PopoverTitle>
        <div className="mt-1.5 flex flex-col gap-2 text-label leading-relaxed text-muted-foreground">
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function StepSectionHeading({
  title,
  hint,
  className,
}: Readonly<{ title: string; hint?: ReactNode; className?: string }>) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <h3 className="font-sans text-xs font-semibold text-subtle-foreground">
        {title}
      </h3>
      {hint === undefined ? null : (
        <InfoHint title={title} className="-my-1">
          {hint}
        </InfoHint>
      )}
    </div>
  );
}
