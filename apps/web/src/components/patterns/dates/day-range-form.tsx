import { useState } from 'react';
import { formatDate, localTimeZone } from '@/lib/format/time';
import { Calendar, type CalendarDayDetails } from '@/components/ui/calendar';
import {
  dateOf,
  localDateOf,
  type LocalDate,
} from '@/components/ui/date-time-parts';
import { FieldError } from '@/components/ui/field';

/** A picked day in words, e.g. "Sep 14, 2026". */
function dayWords(day: LocalDate): string {
  const date = dateOf(day);
  return date === undefined ? day : formatDate(date.toISOString());
}

/**
 * Whole days in the person's own time zone, picked on one calendar: one tap
 * picks a day and applies it, the next extends it into a range and applies
 * that. `onApply` answers with a message when the owner refuses the range.
 */
export function DayRangeForm({
  initial,
  dayDetails,
  markedDays,
  bounds,
  onApply,
}: Readonly<{
  /** Days already chosen; empty text where an end is still open. */
  initial?: Readonly<{ from: string; to: string }> | undefined;
  dayDetails?: CalendarDayDetails | undefined;
  markedDays?: ReadonlySet<LocalDate> | undefined;
  bounds?: Readonly<{ from: LocalDate; to: LocalDate }> | undefined;
  onApply: (from: LocalDate, to: LocalDate) => string | undefined;
}>) {
  const [from, setFrom] = useState(initial?.from ?? '');
  const [to, setTo] = useState(initial?.to ?? '');
  // A single applied day can still be extended when the calendar reopens.
  const [extending, setExtending] = useState(
    initial !== undefined &&
      initial.from !== '' &&
      (initial.to === '' || initial.to === initial.from),
  );
  const [error, setError] = useState<string>();
  const today = localDateOf(new Date());

  function pick(day: LocalDate) {
    const [first, last] =
      extending && from !== '' ? ordered(from, day) : [day, day];
    const problem = onApply(first, last);
    setError(problem);
    if (problem !== undefined) return;
    setFrom(first);
    setTo(last);
    setExtending(!extending);
  }

  return (
    <div className="min-w-0">
      <p aria-live="polite" className="text-meta text-muted-foreground">
        {rangeCaption(from, to)}
      </p>
      <div className="mt-2">
        <Calendar
          value={undefined}
          {...(bounds === undefined ? {} : { min: bounds.from })}
          max={bounds?.to ?? today}
          markedDays={markedDays}
          dayDetails={dayDetails}
          range={{
            ...(from === '' ? {} : { from }),
            ...(to === '' ? {} : { to }),
          }}
          onSelect={pick}
        />
      </div>
      <p className="mt-2 text-xs text-subtle-foreground">
        Dates shown in {bounds === undefined ? localTimeZone() : 'UTC'}.{' '}
        {extending ? ' Pick another day to extend the range.' : null}
      </p>
      {error === undefined ? null : (
        <FieldError className="mt-2">{error}</FieldError>
      )}
    </div>
  );
}

/** Two days, earliest first. */
function ordered(a: LocalDate, b: LocalDate): readonly [LocalDate, LocalDate] {
  return a <= b ? [a, b] : [b, a];
}

function rangeCaption(from: LocalDate, to: LocalDate): string {
  if (from === '') {
    return 'Pick the first day.';
  }
  if (to === '') {
    return `From ${dayWords(from)}. Now pick the last day.`;
  }
  if (from === to) {
    return dayWords(from);
  }
  return `${dayWords(from)} to ${dayWords(to)}`;
}
