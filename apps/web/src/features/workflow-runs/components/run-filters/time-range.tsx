import { shiftDays } from '@/components/ui/date-time-parts';
import { daySearch, pickedDay } from '../../model/list/recent-days';
import { DayRangePicker } from '@/components/patterns/dates/day-range-picker';
import type { CalendarDayDetails } from '@/components/ui/calendar';
import {
  presetRangeLabel,
  timeRangeLabel,
} from '../../model/list/run-filter-labels';
import {
  customRangeInputs,
  customRangeSearch,
  presetRangeSearch,
  localDateValue,
  withoutTimeRange,
  type RunSearch,
} from '../../model/list/run-search';

/**
 * When runs were created: rolling presets, or a custom range of calendar
 * days in the person's own time zone (shown, never silently UTC).
 */
export function TimeRangeFilter({
  search,
  onSearchChange,
  dayDetails,
  countScope,
  now,
  dayShownInStrip,
}: Readonly<{
  search: RunSearch;
  dayDetails: CalendarDayDetails;
  countScope: string;
  now: number;
  dayShownInStrip: boolean;
  onSearchChange: (search: RunSearch) => void;
}>) {
  const today = localDateValue(now);
  const yesterday = shiftDays(today, -1);
  const picked = pickedDay(search);
  const rollingRanges = ['24h', '7d', '30d'] as const;
  return (
    <DayRangePicker
      title="When runs started"
      description={countScope}
      label={dayShownInStrip ? undefined : timeRangeLabel(search)}
      emptyLabel="Pick dates"
      className="w-44 justify-start [&>span]:min-w-0 [&>span]:flex-1 [&>span]:text-left"
      presets={[
        {
          label: 'Today',
          selected: picked === today,
          apply: () => {
            onSearchChange(daySearch(search, today));
          },
        },
        {
          label: 'Yesterday',
          selected: picked === yesterday,
          apply: () => {
            onSearchChange(daySearch(search, yesterday));
          },
        },
        ...rollingRanges.map((range) => ({
          label: presetRangeLabel(range),
          selected: search.range === range,
          apply: () => {
            onSearchChange(presetRangeSearch(search, range, Date.now()));
          },
        })),
      ]}
      initial={
        search.range === 'custom' ? customRangeInputs(search) : undefined
      }
      dayDetails={dayDetails}
      onApply={(from, to) => {
        const result = customRangeSearch(search, from, to);
        if (!result.ok) return result.message;
        onSearchChange(result.search);
        return undefined;
      }}
      onClear={() => {
        onSearchChange(withoutTimeRange(search));
      }}
    />
  );
}
