import type { CalendarDayDetails } from '@/components/ui/calendar';
import { useState } from 'react';
import { CalendarRangeIcon, ChevronDownIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { LocalDate } from '@/components/ui/date-time-parts';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { DayRangeForm } from './day-range-form';

type Preset = Readonly<{
  label: string;
  selected?: boolean;
  apply: () => void;
}>;

type DayRangeOptionsProps = Readonly<{
  label: string | undefined;
  presets: readonly Preset[];
  initial?: Readonly<{ from: LocalDate; to: LocalDate }> | undefined;
  dayDetails?: CalendarDayDetails | undefined;
  markedDays?: ReadonlySet<LocalDate> | undefined;
  bounds?: Readonly<{ from: LocalDate; to: LocalDate }> | undefined;
  onApply: (from: LocalDate, to: LocalDate) => string | undefined;
  onClear: () => void;
  onPresetApplied?: () => void;
}>;

export function DayRangePicker({
  title,
  description,
  emptyLabel = 'Any time',
  ...options
}: DayRangeOptionsProps &
  Readonly<{
    title: string;
    description?: string;
    emptyLabel?: string;
  }>) {
  const { label } = options;
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="filter"
            // One width whatever is chosen, so picking a range never moves
            // the filters beside it.
            className="w-full justify-start sm:w-48"
            data-placeholder={label === undefined ? '' : undefined}
            aria-label={`When: ${label ?? emptyLabel}`}
          />
        }
      >
        <CalendarRangeIcon aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-left">
          {label ?? emptyLabel}
        </span>
        <ChevronDownIcon aria-hidden="true" className="opacity-60" />
      </PopoverTrigger>
      <PopoverContent className="w-[min(30rem,calc(100vw-2rem))]">
        <PopoverTitle>{title}</PopoverTitle>
        {description === undefined ? null : (
          <PopoverDescription>{description}</PopoverDescription>
        )}
        <div className="mt-3">
          <DayRangeOptions
            {...options}
            onPresetApplied={() => {
              setOpen(false);
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function DayRangeOptions({
  label,
  presets,
  initial,
  dayDetails,
  markedDays,
  bounds,
  onApply,
  onClear,
  onPresetApplied,
}: DayRangeOptionsProps) {
  const [presetRevision, setPresetRevision] = useState(0);
  function applyPreset(apply: () => void) {
    apply();
    setPresetRevision((revision) => revision + 1);
    onPresetApplied?.();
  }
  return (
    <div className="grid gap-3 sm:grid-cols-[auto_minmax(17.5rem,1fr)]">
      <div
        className="flex flex-wrap content-start gap-1 sm:flex-col"
        role="group"
        aria-label="Quick ranges"
      >
        {presets.map((preset) => (
          <Button
            key={preset.label}
            type="button"
            size="sm"
            variant={preset.selected ? 'default' : 'ghost'}
            aria-pressed={preset.selected}
            onClick={() => {
              applyPreset(preset.apply);
            }}
          >
            {preset.label}
          </Button>
        ))}
        {label === undefined ? null : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              applyPreset(onClear);
            }}
          >
            Any time
          </Button>
        )}
      </div>
      <DayRangeForm
        key={presetRevision}
        initial={initial}
        markedDays={markedDays}
        dayDetails={dayDetails}
        bounds={bounds}
        // Each tap applies at once; the calendar stays open so a second
        // tap can extend the day into a range.
        onApply={onApply}
      />
    </div>
  );
}
