import type { ReactNode } from 'react';
import { FilterRow } from './lists/filter-row';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from './page-header';

/**
 * The header of a page with several views, such as the Inbox: the title, then
 * one row with the views on the left and the open view's filters on the
 * right. Every view uses it, so switching never moves a control.
 */
export function ViewsHeader({
  title,
  description,
  level = 1,
  views,
  filters,
  filtersLabel,
  actions,
}: Readonly<{
  title: string;
  description?: ReactNode;
  level?: 1 | 2;
  /** Left out when this person has a single view. */
  views?: ReactNode;
  filters: ReactNode;
  filtersLabel: string;
  actions?: ReactNode;
}>) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader>
        <div className="min-w-0">
          <PageHeaderTitle level={level}>{title}</PageHeaderTitle>
          {description === undefined ? null : (
            <PageHeaderDescription>{description}</PageHeaderDescription>
          )}
        </div>
        {actions === undefined ? null : (
          <PageHeaderActions>{actions}</PageHeaderActions>
        )}
      </PageHeader>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        {views}
        <FilterRow
          role="group"
          aria-label={filtersLabel}
          narrow="two-columns"
          className="max-sm:w-full"
        >
          {filters}
        </FilterRow>
      </div>
    </div>
  );
}
