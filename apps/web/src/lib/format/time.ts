// Shared, locale-aware time formatting. Inputs are ISO strings from the API
// or epoch milliseconds; missing values render as an em dash.

import { FORMAT_LOCALE } from './locale';
import { pluralWord } from '@/lib/format/count';

const dateTimeFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const dateFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  dateStyle: 'medium',
});
const clockFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  second: '2-digit',
});
const shortTimeFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  timeStyle: 'short',
});
const short24HourFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const wallClockFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  timeStyle: 'short',
  timeZone: 'UTC',
});

/** Format a wall-clock hour without shifting it into the browser's time zone. */
export function formatWallClock(hour: number, minute: number): string {
  return wallClockFormatter.format(Date.UTC(2000, 0, 1, hour, minute));
}

const dayHeadingFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  day: 'numeric',
  month: 'short',
});
const utcDayHeadingFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const dayWithYearFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const relativeFormatters = {
  narrow: new Intl.RelativeTimeFormat(FORMAT_LOCALE, {
    numeric: 'auto',
    style: 'narrow',
  }),
  long: new Intl.RelativeTimeFormat(FORMAT_LOCALE, {
    numeric: 'auto',
    style: 'long',
  }),
} as const;

const MISSING = '—';

function toDate(value: string | number | null | undefined): Date | undefined {
  if (value === null || value === undefined) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function formatDateTime(value: string | null | undefined): string {
  const date = toDate(value);
  return date === undefined ? MISSING : dateTimeFormatter.format(date);
}

export function formatDate(value: string | null | undefined): string {
  const date = toDate(value);
  return date === undefined ? MISSING : dateFormatter.format(date);
}

/** Wall-clock time with seconds, e.g. 14:31:02, for logs. */
export function formatClock(value: string | null | undefined): string {
  const date = toDate(value);
  return date === undefined ? MISSING : clockFormatter.format(date);
}

/** Just the time today; with the date any other day, so last Tuesday's run says so. */
export function formatMoment(value: string | null | undefined): string {
  const date = toDate(value);
  if (date === undefined) return MISSING;
  return date.toDateString() === new Date().toDateString()
    ? clockFormatter.format(date)
    : dateTimeFormatter.format(date);
}

/**
 * Wall-clock time to the minute in the person's locale, e.g. 14:31 or
 * 2:31 PM: when something last happened, where seconds are noise.
 */
export function formatShortTime(
  value: string | number | null | undefined,
  clock: 'regional' | 'h23' = 'regional',
): string {
  const date = toDate(value);
  if (date === undefined) return MISSING;
  return (clock === 'h23' ? short24HourFormatter : shortTimeFormatter).format(
    date,
  );
}

/** A compact date, e.g. "2 Feb". */
export function formatDayMonth(value: string): string {
  const date = toDate(value);
  if (date === undefined) return MISSING;
  const month = dayHeadingFormatter
    .formatToParts(date)
    .find((part) => part.type === 'month')?.value;
  return `${String(date.getDate())} ${month ?? ''}`.trimEnd();
}

/** A calendar date sent as YYYY-MM-DD, kept on the named day in every zone. */
export function formatUtcDayMonth(value: string): string {
  const date = toDate(value);
  return date === undefined ? MISSING : utcDayHeadingFormatter.format(date);
}

/** A compact local range, with a year when either endpoint is outside this year. */
export function formatDayRange(
  start: Date,
  end: Date,
  now = Date.now(),
): string {
  const year = new Date(now).getFullYear();
  const formatter =
    start.getFullYear() === year && end.getFullYear() === year
      ? dayHeadingFormatter
      : dayWithYearFormatter;
  return start <= end
    ? formatter.formatRange(start, end)
    : formatter.format(start);
}

/** "Today", "Yesterday" or "24 Sep" for grouping lists by day. */
export function formatDayHeading(value: string, now = Date.now()): string {
  const date = toDate(value);
  if (date === undefined) return MISSING;
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  if (date.getTime() >= startOfToday.getTime()) return 'Today';
  if (date.getTime() >= startOfYesterday.getTime()) return 'Yesterday';
  return dayHeadingFormatter.format(date);
}

/**
 * "12m ago", "in 3h", "yesterday"; spelled out ("in 2 days") where a calm
 * sentence reads better than an instrument.
 */
export function formatRelativeTime(
  value: string | null | undefined,
  now = Date.now(),
  style: keyof typeof relativeFormatters = 'narrow',
): string {
  const relativeFormatter = relativeFormatters[style];
  const date = toDate(value);
  if (date === undefined) return MISSING;
  const seconds = Math.round((date.getTime() - now) / 1000);
  const magnitude = Math.abs(seconds);
  // Under a minute away: a next run at 7:32 is coming up, not "just now".
  if (magnitude < 45) return seconds > 0 ? 'in a moment' : 'just now';
  if (magnitude < 3_600)
    return relativeFormatter.format(Math.round(seconds / 60), 'minute');
  if (magnitude < 86_400)
    return relativeFormatter.format(Math.round(seconds / 3_600), 'hour');
  return relativeFormatter.format(Math.round(seconds / 86_400), 'day');
}

/**
 * {@link formatRelativeTime} for something that already happened. A clock
 * that ticks once a minute, or a server clock slightly ahead, can put a fresh
 * event after "now"; it still reads "just now", never "in a moment".
 */
export function formatElapsedTime(
  value: string | null | undefined,
  now = Date.now(),
): string {
  const date = toDate(value);
  if (date === undefined) return MISSING;
  return formatRelativeTime(value, Math.max(now, date.getTime()));
}

/** Compact duration, one style everywhere: 0.12s, 4.2s, 15s, 1m 12s, 2h 05m. */
export function formatDurationMs(
  durationMs: number | null | undefined,
): string {
  if (durationMs === null || durationMs === undefined || durationMs < 0)
    return MISSING;
  if (durationMs === 0) return '0s';
  if (durationMs < 1_000)
    return `${(durationMs / 1_000).toFixed(2).replace(/0$/u, '')}s`;
  if (durationMs < 60_000)
    return `${(durationMs / 1_000).toFixed(1).replace(/\.0$/u, '')}s`;
  const totalSeconds = Math.floor(durationMs / 1_000);
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0)
    return `${String(hours)}h ${String(minutes).padStart(2, '0')}m`;
  return `${String(minutes)}m ${String(seconds).padStart(2, '0')}s`;
}

const SPAN_UNITS = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
] as const;

/** A span as people say it, in its largest exact unit: "7 days", "1 hour", "90 minutes". */
export function formatTimeSpan(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const [unit, size] = SPAN_UNITS.find(
    ([, unitSeconds]) => seconds >= unitSeconds && seconds % unitSeconds === 0,
  ) ?? ['second', 1];
  const amount = seconds / size;
  return `${String(amount)} ${pluralWord(amount, unit)}`;
}

/** "0:24", "4:59" — the instrument voice for a countdown in whole seconds. */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes)}:${String(seconds % 60).padStart(2, '0')}`;
}

const zonedFormatters = new Map<string, Intl.DateTimeFormat>();

/**
 * Weekday, date and time on a named place's clock, with that clock's own
 * zone name so a daylight-saving change shows: "Sun, 8 Mar, 03:00 EDT" for
 * `America/New_York`. Invalid zones render a dash.
 */
export function formatDateTimeInZone(
  value: string | null | undefined,
  timeZone: string,
): string {
  const date = toDate(value);
  if (date === undefined) return MISSING;
  let formatter = zonedFormatters.get(timeZone);
  if (formatter === undefined) {
    try {
      formatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
        timeZone,
      });
    } catch {
      return MISSING;
    }
    zonedFormatters.set(timeZone, formatter);
  }
  return formatter.format(date);
}

/** The person's IANA time zone, e.g. `Europe/Berlin`. */
export function localTimeZone({
  current = false,
}: Readonly<{ current?: boolean }> = {}): string {
  const formatter = current
    ? // react-doctor-disable-next-line react-doctor/js-hoist-intl -- Schedule editing asks for the current system zone. A cached formatter retains its original zone.
      new Intl.DateTimeFormat(FORMAT_LOCALE)
    : dateTimeFormatter;
  return formatter.resolvedOptions().timeZone;
}

/** "UTC+2" or "UTC−3:30", from the browser's current offset. */
export function localUtcOffset(date = new Date()): string {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '−';
  const hours = Math.floor(Math.abs(offsetMinutes) / 60);
  const minutes = Math.abs(offsetMinutes) % 60;
  return `UTC${sign}${String(hours)}${minutes === 0 ? '' : `:${String(minutes).padStart(2, '0')}`}`;
}

const calendarDayFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const monthYearFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  month: 'long',
  year: 'numeric',
});
const weekdayFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  weekday: 'short',
});

/** A calendar day spelled out: "Friday, 25 September 2026". */
export function formatCalendarDay(date: Date): string {
  return calendarDayFormatter.format(date);
}

/** A calendar's month heading: "September 2026". */
export function formatMonthYear(date: Date): string {
  return monthYearFormatter.format(date);
}

const monthFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, {
  month: 'long',
});

/** The month alone, for a calendar's heading: "September". */
export function formatMonthName(date: Date): string {
  return monthFormatter.format(date);
}

/** A day in a strip of recent days: "Tue 24". */
export function formatWeekdayDate(date: Date): string {
  return `${weekdayFormatter.format(date)} ${String(date.getDate())}`;
}

/** Short weekday names from Monday: "Mon" … "Sun". */
export function weekdayNames(): readonly string[] {
  // 2024-01-01 was a Monday.
  return Array.from({ length: 7 }, (_, day) =>
    weekdayFormatter.format(new Date(2024, 0, 1 + day)),
  );
}
