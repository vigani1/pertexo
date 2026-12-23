import { useId, useState } from 'react';
import type { DataTableDefinition } from '@pertexo/contracts';
import { dataTableCsvValue, type DataTableQuery } from '@pertexo/node-sdk';
import { ListFilterIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DismissibleFilterChip } from '@/components/patterns/lists/filter-chip';
import { FilterRow } from '@/components/patterns/lists/filter-row';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ChoiceSelect } from '@/components/patterns/choice-select';
import { tableCellText } from '../model/values';
const OPERATORS = [
  { value: 'equals', label: 'Equals' },
  { value: 'not_equals', label: 'Does not equal' },
  { value: 'contains', label: 'Contains text' },
  { value: 'greater_than', label: 'Greater than' },
  { value: 'less_than', label: 'Less than' },
];

/** The rows' one filter, in one row above the grid. */
export function DataTableFilters({
  table,
  query,
  onChange,
}: Readonly<{
  table: DataTableDefinition;
  query: DataTableQuery;
  onChange: (query: DataTableQuery) => void;
}>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [column, setColumn] = useState(table.columns[0]?.name ?? '');
  const [operator, setOperator] = useState('equals');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();
  const active = query.filters[0];
  return (
    <FilterRow>
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) {
            setColumn(active?.column ?? table.columns[0]?.name ?? '');
            setOperator(active?.operator ?? 'equals');
            setValue(
              active === undefined ? '' : (tableCellText(active.value) ?? ''),
            );
            setError(undefined);
          }
          setOpen(next);
        }}
      >
        <PopoverTrigger render={<Button variant="filter" />}>
          <ListFilterIcon aria-hidden="true" data-icon="inline-start" />
          Filter
        </PopoverTrigger>
        <PopoverContent className="w-80 max-w-[calc(100vw-2rem)]">
          <PopoverTitle>Filter rows</PopoverTitle>
          <form
            aria-label="Filter rows"
            className="mt-3 flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const field = table.columns.find((item) => item.name === column);
              if (field === undefined) return;
              try {
                const parsed = dataTableCsvValue(
                  field,
                  value,
                ) as DataTableQuery['filters'][number]['value'];
                onChange({
                  ...query,
                  offset: 0,
                  filters: [
                    {
                      column,
                      operator:
                        operator as DataTableQuery['filters'][number]['operator'],
                      value: parsed,
                    },
                  ],
                });
                setOpen(false);
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : 'Check the filter value.',
                );
              }
            }}
          >
            <LabelledField id={`${id}-column`} label="Column">
              {(control) => (
                <ChoiceSelect
                  id={control.id}
                  value={column}
                  className="w-full"
                  choices={table.columns.map((item) => ({
                    value: item.name,
                    label: item.name,
                  }))}
                  onChange={setColumn}
                />
              )}
            </LabelledField>
            <LabelledField id={`${id}-match`} label="Match">
              {(control) => (
                <ChoiceSelect
                  id={control.id}
                  value={operator}
                  className="w-full"
                  choices={OPERATORS}
                  onChange={setOperator}
                />
              )}
            </LabelledField>
            <LabelledField id={`${id}-value`} label="Value">
              {(control) => (
                <Input
                  {...control}
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                  }}
                />
              )}
            </LabelledField>
            {error === undefined ? null : (
              <Notice tone="warning">{error}</Notice>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Apply filter
              </Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>
      {active === undefined ? null : (
        <DismissibleFilterChip
          removeLabel="Clear filter"
          label={`${active.column} ${OPERATORS.find((item) => item.value === active.operator)?.label.toLowerCase() ?? ''} ${tableCellText(active.value) ?? ''}`}
          onRemove={() => {
            onChange({ ...query, filters: [], offset: 0 });
          }}
        />
      )}
    </FilterRow>
  );
}

/** The rows' order, beside the row actions so filters keep their own row. */
export function DataTableSort({
  table,
  query,
  onChange,
}: Readonly<{
  table: DataTableDefinition;
  query: DataTableQuery;
  onChange: (query: DataTableQuery) => void;
}>) {
  return (
    <ChoiceSelect
      label="Sort"
      className="w-40 max-w-full"
      value={
        query.sort === undefined
          ? ''
          : `${query.sort.column}:${query.sort.direction}`
      }
      choices={[
        { value: '', label: 'Creation order' },
        ...table.columns.flatMap((item) => [
          { value: `${item.name}:asc`, label: `${item.name} ↑` },
          { value: `${item.name}:desc`, label: `${item.name} ↓` },
        ]),
      ]}
      onChange={(next) => {
        const [sortColumn, direction] = next.split(':');
        const { sort: _sort, ...rest } = query;
        onChange(
          next === ''
            ? { ...rest, offset: 0 }
            : {
                ...rest,
                offset: 0,
                sort: {
                  column: sortColumn ?? '',
                  direction: direction === 'desc' ? 'desc' : 'asc',
                },
              },
        );
      }}
    />
  );
}
