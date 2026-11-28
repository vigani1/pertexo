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
  runPresetRanges,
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
}: Readonly<{
  search: RunSearch;
  dayDetails: CalendarDayDetails;
  countScope: string;
  onSearchChange: (search: RunSearch) => void;
}>) {
  return (
    <DayRangePicker
      title="When runs started"
      description={countScope}
      label={timeRangeLabel(search)}
      emptyLabel="Pick dates"
      className="justify-start"
      presets={runPresetRanges.map((range) => ({
        label: presetRangeLabel(range),
        selected: search.range === range,
        apply: () => {
          onSearchChange(presetRangeSearch(search, range, Date.now()));
        },
      }))}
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
