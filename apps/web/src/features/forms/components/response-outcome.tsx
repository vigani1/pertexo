import type { ReactNode } from 'react';
import { CoreOrb } from '@/components/patterns/core/orb';
import {
  SystemState,
  SystemStateActions,
  SystemStateArt,
  SystemStateDescription,
  SystemStateTitle,
} from '@/components/patterns/states/system';

/** What became of a sent response, in the place its form stood. */
export function ResponseOutcome({
  title,
  message,
  actions,
}: Readonly<{ title: string; message: ReactNode; actions?: ReactNode }>) {
  return (
    <SystemState>
      <SystemStateArt>
        <CoreOrb state="idle" className="size-40" />
      </SystemStateArt>
      <SystemStateTitle>{title}</SystemStateTitle>
      <SystemStateDescription className="wrap-anywhere whitespace-pre-wrap">
        {message}
      </SystemStateDescription>
      {actions === undefined ? null : (
        <SystemStateActions>{actions}</SystemStateActions>
      )}
    </SystemState>
  );
}
