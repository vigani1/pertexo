import {
  useRunDayDetails,
  type RunDayScope,
} from '../../hooks/use-run-day-details';
import { RecentDays } from './recent-days';
import { RunDayCount } from './day-count';
import { CLOCK_TICK, useNow } from '@/lib/hooks/use-now';
import { BusinessValueFilter } from './business-value';
import { DismissibleFilterChip } from '@/components/patterns/lists/filter-chip';
import { FilterRow } from '@/components/patterns/lists/filter-row';
import {
  daySearch,
  pickedDay,
  recentRunDays,
} from '../../model/list/recent-days';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { runFilterChips } from '../../model/list/run-filter-labels';
import {
  clearedRunSearch,
  withoutRunFilter,
  withoutTimeRange,
  type RunSearch,
} from '../../model/list/run-search';
import {
  describeRunStatus,
  describeTrigger,
  runStatuses,
  runTriggerTypes,
  type RunStatus,
  type RunTriggerType,
} from '../../model/presentation/run-status';
import { TimeRangeFilter } from './time-range';

const statusItems = [
  { value: null, label: 'Any status' },
  ...runStatuses.map((status) => ({
    value: status,
    label: describeRunStatus({ status }).label,
  })),
];

const triggerItems = [
  { value: null, label: 'Any trigger' },
  ...runTriggerTypes.map((trigger) => ({
    value: trigger,
    label: describeTrigger(trigger),
  })),
];

/**
 * The filter bar. Every value lives in the URL: status and time are sent to
 * the API, the trigger narrows the loaded runs. The workflow control is a
 * slot because only the workspace-wide list has one.
 */
export function RunFilters({
  search,
  onSearchChange,
  workflowFilter,
  workflowName,
  scope,
}: Readonly<{
  search: RunSearch;
  onSearchChange: (search: RunSearch) => void;
  workflowFilter?: ReactNode;
  workflowName?: string;
  scope: RunDayScope;
}>) {
  const now = useNow({ intervalMs: CLOCK_TICK.relativeTime });
  const workflowId = scope.workflowId ?? search.workflowId;
  const detailFor = useRunDayDetails(scope, workflowId, now);
  const days = recentRunDays(now);
  const selected = pickedDay(search);
  const selectedInStrip = days.some((day) => day.value === selected);
  const chips = runFilterChips(search, workflowName);
  const countScope =
    workflowId === undefined
      ? 'Daily totals for all workspace runs.'
      : 'Daily totals for all runs of this workflow.';
  const dates = (
    <TimeRangeFilter
      search={search}
      onSearchChange={onSearchChange}
      countScope={countScope}
      now={now}
      dayDetails={(day) => {
        const detail = detailFor(day);
        return detail === undefined
          ? undefined
          : {
              label: detail.label,
              content: <RunDayCount detail={detail} />,
            };
      }}
    />
  );
  return (
    <div className="flex flex-col gap-4">
      <FilterRow narrow="two-columns" className="sm:[&>[role=search]]:mr-auto">
        {workflowFilter}
        <Select
          modal={false}
          items={statusItems}
          value={search.status ?? null}
          onValueChange={(value: RunStatus | null) => {
            const rest = withoutRunFilter(search, 'status');
            onSearchChange(value === null ? rest : { ...rest, status: value });
          }}
        >
          <SelectTrigger aria-label="Status" className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statusItems.map((item) => (
              <SelectItem key={item.value ?? 'any'} value={item.value}>
                {item.value === null ? null : (
                  <StatusMark
                    display="mark"
                    tone={describeRunStatus({ status: item.value }).tone}
                  />
                )}
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <RunTriggerFilter search={search} onSearchChange={onSearchChange} />
        <BusinessValueFilter search={search} onSearchChange={onSearchChange} />
        {dates}
      </FilterRow>
      <RecentDays
        days={days}
        selected={selected}
        countScope={countScope}
        detailFor={detailFor}
        onPick={(day) => {
          onSearchChange(daySearch(search, day));
        }}
      />
      <AppliedRunFilters
        chips={chips}
        showTimeChip={!selectedInStrip}
        search={search}
        onSearchChange={onSearchChange}
      />
    </div>
  );
}

function RunTriggerFilter({
  search,
  onSearchChange,
}: Readonly<{
  search: RunSearch;
  onSearchChange: (search: RunSearch) => void;
}>) {
  return (
    <Select
      modal={false}
      items={triggerItems}
      value={search.trigger ?? null}
      onValueChange={(value: RunTriggerType | null) => {
        const rest = withoutRunFilter(search, 'trigger');
        onSearchChange(value === null ? rest : { ...rest, trigger: value });
      }}
    >
      <SelectTrigger aria-label="Trigger" className="w-full sm:w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {triggerItems.map((item) => (
          <SelectItem key={item.value ?? 'any'} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function AppliedRunFilters({
  chips,
  showTimeChip,
  search,
  onSearchChange,
}: Readonly<{
  chips: ReturnType<typeof runFilterChips>;
  showTimeChip: boolean;
  search: RunSearch;
  onSearchChange: (search: RunSearch) => void;
}>) {
  const visible = showTimeChip
    ? chips
    : chips.filter((chip) => chip.key !== 'time');
  return visible.length === 0 ? null : (
    <FilterRow role="group" aria-label="Applied run filters">
      {visible.map((chip) => (
        <DismissibleFilterChip
          key={chip.key}
          label={chip.label}
          removeLabel={`Remove filter ${chip.label}`}
          onRemove={() => {
            onSearchChange(
              chip.key === 'time'
                ? withoutTimeRange(search)
                : withoutRunFilter(search, chip.key),
            );
          }}
        />
      ))}
      {/* One chip clears with its ×; several also clear at once, here
              beside them rather than as another row in the toolbar. */}
      {chips.length > 1 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            onSearchChange(clearedRunSearch(search));
          }}
        >
          Clear filters
        </Button>
      ) : null}
    </FilterRow>
  );
}
