import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Ref } from 'react';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import { FilterRow } from '@/components/patterns/lists/filter-row';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LoadMore } from '@/components/patterns/lists/load-more';
import type { ApiClient } from '@/lib/api/client';
import {
  updateWorkflowListSearch,
  type WorkflowListSearch,
  type WorkflowListSearchUpdate,
} from '../../model/list-view';
import { useWorkflowFilterVocabulary } from '../../hooks/organization/use-filter-vocabulary';
import {
  OrganizationNameFilter,
  OrganizationVocabularyControls,
  OrganizationVocabularyReadFailure,
  WorkflowFavoritesFilter,
} from './vocabulary';

export function WorkflowOrganizationFilters({
  apiClient,
  userId,
  workspace,
  search,
  filterRef,
  onSearchChange,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  search: WorkflowListSearch;
  filterRef: Ref<HTMLInputElement>;
  onSearchChange: (search: WorkflowListSearchUpdate) => void | Promise<void>;
}>) {
  const vocabulary = useWorkflowFilterVocabulary(
    apiClient,
    userId,
    workspace.id,
  );
  const change = (next: Parameters<typeof updateWorkflowListSearch>[1]) => {
    return onSearchChange((current) => updateWorkflowListSearch(current, next));
  };
  return (
    <section
      aria-label="Find and organize workflows"
      className="flex flex-col gap-3"
    >
      <FilterRow narrow="two-columns">
        <div className="col-span-full w-full sm:w-auto sm:min-w-48 sm:flex-[1_1_16rem] xl:max-w-80">
          <OrganizationNameFilter
            query={search.query ?? ''}
            filterRef={filterRef}
            onChange={(query) => {
              return change({ query });
            }}
          />
        </div>
        <WorkflowStateFilter
          search={search}
          onChange={(next) => {
            void change(next);
          }}
        />
        <OrganizationVocabularyControls
          folders={vocabulary.folders}
          tags={vocabulary.tags}
          search={search}
          onChange={(next) => void change(next)}
        />
        <WorkflowSortControl
          sort={search.sort ?? 'updated'}
          onChange={(sort) => void change({ sort })}
        />
        <WorkflowFavoritesFilter
          active={search.favoritesOnly === 'true'}
          onChange={(active) => {
            void change({ favoritesOnly: active ? 'true' : null });
          }}
        />
      </FilterRow>
      <LoadMore
        subject="tags"
        label="Load more tags"
        hasNextPage={vocabulary.hasMoreTags}
        loading={vocabulary.loadingTags}
        failed={vocabulary.failedNextTags}
        onLoadMore={vocabulary.loadMoreTags}
      />
      {vocabulary.failed ? (
        <OrganizationVocabularyReadFailure
          denied={vocabulary.denied}
          showing={vocabulary.showing}
          onRetry={vocabulary.retry}
        />
      ) : null}
    </section>
  );
}

function WorkflowStateFilter({
  search,
  onChange,
}: Readonly<{
  search: WorkflowListSearch;
  onChange: (search: Parameters<typeof updateWorkflowListSearch>[1]) => void;
}>) {
  return (
    <ToggleGroup
      aria-label="Which workflows to show"
      value={[
        search.view === 'archived'
          ? 'archived'
          : (search.publication ?? search.view ?? 'active'),
      ]}
      onValueChange={([view]) => {
        if (view === 'live' || view === 'drafts')
          onChange({ view: 'active', publication: view });
        else if (view === 'archived' || view === 'all' || view === 'active')
          onChange({ view, publication: null });
      }}
    >
      <ToggleGroupItem value="active">Active</ToggleGroupItem>
      <ToggleGroupItem value="live">Published</ToggleGroupItem>
      <ToggleGroupItem value="drafts">Drafts</ToggleGroupItem>
      <ToggleGroupItem value="archived">Archived</ToggleGroupItem>
      <ToggleGroupItem value="all">All</ToggleGroupItem>
    </ToggleGroup>
  );
}

const sortOptions = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'created', label: 'Oldest first' },
] as const;

function WorkflowSortControl({
  sort,
  onChange,
}: Readonly<{
  sort: 'updated' | 'created';
  onChange: (sort: 'updated' | 'created') => void;
}>) {
  return (
    <Select
      modal={false}
      items={sortOptions}
      value={sort}
      onValueChange={(next) => {
        if (next === 'updated' || next === 'created') onChange(next);
      }}
    >
      <SelectTrigger aria-label="Sort workflows" className="w-43">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {sortOptions.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
