import type { ReactNode } from 'react';
import { CoreOrb } from '@/components/patterns/core/orb';
import {
  SystemState,
  SystemStateActions,
  SystemStateArt,
  SystemStateDescription,
  SystemStateTitle,
} from './system';

/**
 * A page, workflow, run or form that isn't there, with its page's frame still
 * around it: it takes the middle of the space the page would have filled, and says the way on
 * when there is one.
 */
export function MissingState({
  title,
  description,
  children,
}: Readonly<{ title: string; description: string; children?: ReactNode }>) {
  return (
    <div className="grid min-h-[calc(100svh-14rem)] place-items-center">
      <SystemState>
        <SystemStateArt>
          <CoreOrb state="idle" className="size-40" />
        </SystemStateArt>
        <SystemStateTitle>{title}</SystemStateTitle>
        <SystemStateDescription>{description}</SystemStateDescription>
        {children === undefined ? null : (
          <SystemStateActions>{children}</SystemStateActions>
        )}
      </SystemState>
    </div>
  );
}
