import { useId } from 'react';
import { FORMAT_LOCALE } from '@/lib/format/locale';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { RecentDay, runDayDetails } from '../../model/list/recent-days';

/** A second click on the selected day clears it. The calendar covers older days. */
export function RecentDays({
  days,
  selected,
  onPick,
  countScope,
  detailFor,
}: Readonly<{
  days: readonly RecentDay[];
  selected: string | undefined;
  onPick: (value: string | undefined) => void;
  countScope: string;
  detailFor: ReturnType<typeof runDayDetails>;
}>) {
  const scopeId = useId();
  const activity = days.map((day) => ({ day, detail: detailFor(day.value) }));
  const peak = Math.max(0, ...activity.map(({ detail }) => detail?.runs ?? 0));
  const quiet =
    peak === 0 && activity.every(({ detail }) => detail !== undefined);
  return (
    <div className="flex flex-col gap-1">
      <p id={scopeId} className="text-meta text-muted-foreground">
        {quiet
          ? `No runs in the last ${String(days.length)} days.`
          : countScope}
      </p>
      <ToggleGroup
        appearance="frameless"
        aria-label="Jump to a day"
        aria-describedby={scopeId}
        value={selected === undefined ? [] : [selected]}
        onValueChange={([next]) => {
          onPick(typeof next === 'string' ? next : undefined);
        }}
        className="grid w-full grid-cols-7 gap-1.5 sm:gap-3"
      >
        {activity.map(({ day, detail }) => (
          <ToggleGroupItem
            key={day.value}
            value={day.value}
            aria-label={[day.name, detail?.label].filter(Boolean).join(', ')}
            appearance="day"
            className="h-auto min-w-0 flex-col items-center justify-end px-0.5 py-2 sm:items-start sm:px-2.5 max-sm:min-w-0 pointer-coarse:min-w-0"
          >
            {peak > 0 ? (
              <span
                aria-hidden="true"
                className="flex h-7 items-end gap-1 sm:h-11 sm:gap-1.5"
              >
                {detail !== undefined && detail.runs > 0 ? (
                  <span
                    className="block min-h-0.5 w-3 rounded-[2px] bg-muted-foreground/55 sm:w-6"
                    style={{ height: `${String((detail.runs / peak) * 100)}%` }}
                  />
                ) : null}
                {detail !== undefined && detail.failed > 0 ? (
                  <span
                    className="block min-h-1 w-0.5 rounded-full bg-destructive"
                    style={{
                      height: `${String((detail.failed / peak) * 100)}%`,
                    }}
                  />
                ) : null}
              </span>
            ) : null}
            <span className="max-sm:hidden">{day.label}</span>
            <span className="sm:hidden">{day.shortLabel}</span>
            {peak > 0 && detail !== undefined ? (
              <span
                aria-hidden="true"
                className="w-full truncate font-mono text-caption tabular-nums sm:text-left"
              >
                {detail.runs > 0
                  ? detail.runs.toLocaleString(FORMAT_LOCALE)
                  : '–'}
              </span>
            ) : null}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
