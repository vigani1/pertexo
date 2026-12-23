import type { DataTableColumn } from '@pertexo/node-sdk';
import {
  BracesIcon,
  CalendarIcon,
  HashIcon,
  ToggleRightIcon,
  TypeIcon,
  type LucideIcon,
} from 'lucide-react';

type ColumnType = DataTableColumn['type'];

/**
 * Each column type's name, mark and thread colour, used everywhere a table shows
 * its shape: the swatch on its card, its column chips and grid headers.
 */
export const COLUMN_TYPES: Readonly<
  Record<
    ColumnType,
    Readonly<{
      label: string;
      icon: LucideIcon;
      text: string;
      thread: string;
    }>
  >
> = {
  text: {
    label: 'Text',
    icon: TypeIcon,
    text: 'text-foreground/70',
    thread: 'stroke-foreground/45',
  },
  number: {
    label: 'Number',
    icon: HashIcon,
    text: 'text-action',
    thread: 'stroke-action',
  },
  boolean: {
    label: 'True / false',
    icon: ToggleRightIcon,
    text: 'text-success',
    thread: 'stroke-success',
  },
  date: {
    label: 'Date',
    icon: CalendarIcon,
    text: 'text-secondary',
    thread: 'stroke-secondary',
  },
  json: {
    label: 'JSON',
    icon: BracesIcon,
    text: 'text-warning',
    thread: 'stroke-warning',
  },
};

/** The types a new column can have, named the way people read them. */
export const COLUMN_TYPE_CHOICES = (
  Object.keys(COLUMN_TYPES) as ColumnType[]
).map((value) => ({ value, label: COLUMN_TYPES[value].label }));
