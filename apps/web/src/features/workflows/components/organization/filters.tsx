import { StatusGuide } from '@/components/patterns/guidance/status-guide';
import { WORKFLOW_LIST_GUIDE } from '../../model/guide';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { isAdministrativeRole } from '@pertexo/policy';
import { useState, type Ref } from 'react';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { SlidersHorizontalIcon } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { LoadMore } from '@/components/patterns/lists/load-more';
import type { ApiClient } from '@/lib/api/client';
import {
  clearWorkflowListFilters,
  updateWorkflowListSearch,
  type WorkflowListSearch,
  type WorkflowListSearchUpdate,
} from '../../model/list-view';
import { WorkflowTagsDialog } from './tags/dialog';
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
  const [open, setOpen] = useState(false);
  const [managing, setManaging] = useState(false);
  const filterCount = [
    search.folderId,
    search.tagId,
    search.favoritesOnly,
  ].filter((value) => value !== undefined).length;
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
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-full sm:w-auto sm:min-w-48 sm:flex-[1_1_16rem] xl:max-w-80">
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
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button variant="filter" />}>
            <SlidersHorizontalIcon
              aria-hidden="true"
              data-icon="inline-start"
            />
            Filters{filterCount === 0 ? '' : ` (${String(filterCount)})`}
          </PopoverTrigger>
          <PopoverContent className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-4">
            <PopoverTitle>Filter workflows</PopoverTitle>
            <WorkflowFavoritesFilter
              active={search.favoritesOnly === 'true'}
              onChange={(active) => {
                void change({ favoritesOnly: active ? 'true' : null });
              }}
            />
            <div className="flex flex-wrap justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void change(clearWorkflowListFilters)}
              >
                Clear filters
              </Button>
              <StatusGuide sections={WORKFLOW_LIST_GUIDE} />
            </div>
            {vocabulary.hasMoreTags || isAdministrativeRole(workspace.role) ? (
              <>
                <Separator />
                <div className="flex flex-wrap items-end gap-2">
                  <LoadMore
                    subject="tags"
                    label="Load more tags"
                    hasNextPage={vocabulary.hasMoreTags}
                    loading={vocabulary.loadingTags}
                    failed={vocabulary.failedNextTags}
                    onLoadMore={vocabulary.loadMoreTags}
                  />
                  {isAdministrativeRole(workspace.role) ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setOpen(false);
                        setManaging(true);
                      }}
                    >
                      Manage tags…
                    </Button>
                  ) : null}
                </div>
              </>
            ) : null}
          </PopoverContent>
        </Popover>
      </div>
      {managing ? (
        <WorkflowTagsDialog
          apiClient={apiClient}
          userId={userId}
          workspace={workspace}
          onClose={() => {
            setManaging(false);
          }}
        />
      ) : null}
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
