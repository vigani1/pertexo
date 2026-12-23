import {
  StatusMark,
  type StatusTone,
} from '@/components/patterns/status/status-mark';
import type { RunStatistics } from '../data/statistics.queries';
import { FORMAT_LOCALE } from '@/lib/format/locale';
import { formatDateTime, formatShortTime } from '@/lib/format/time';
import type { ReactNode } from 'react';

/**
 * One exact count in a page header's mono line, e.g. "3 running". Colour
 * means attention, so a zero is plain ink with no mark.
 */
export function RunCount({
  tone,
  count,
  label,
}: Readonly<{ tone: StatusTone; count: number; label: string }>) {
  const words = (
    <span className="text-subtle-foreground">
      <b className="font-medium text-foreground">
        {count.toLocaleString(FORMAT_LOCALE)}
      </b>{' '}
      {label}
    </span>
  );
  if (count === 0)
    return <span className="font-mono text-meta leading-none">{words}</span>;
  return (
    <StatusMark tone={tone} typography="count">
      {words}
    </StatusMark>
  );
}

/** The shared run counts and the time the server measured them. */
export function RunCountSnapshot({
  statistics: { current, asOf },
  children,
}: Readonly<{
  statistics: Pick<RunStatistics, 'current' | 'asOf'>;
  children?: ReactNode;
}>) {
  return (
    <>
      <RunCount tone="live" count={current.running} label="running" />
      <RunCount tone="waiting" count={current.waiting} label="waiting" />
      <RunCount tone="queued" count={current.queued} label="queued" />
      {children}
      <span className="text-subtle-foreground">
        as of{' '}
        <time dateTime={asOf} title={formatDateTime(asOf)}>
          {formatShortTime(asOf)}
        </time>
      </span>
    </>
  );
}
