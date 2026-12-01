import type { WorkflowListQuery, WorkflowSummary } from '@pertexo/contracts';
import { workflowOrganizationListQuerySchema } from '@pertexo/contracts';
import type { StatusTone } from '@/components/patterns/status/status-mark';
import { describeWorkflowState } from './workflow-state';
import { pluralWord } from '@/lib/format/count';

export type WorkflowView = 'active' | 'archived' | 'all';
export type WorkflowSort = 'updated' | 'created';
export type WorkflowListOrder = NonNullable<WorkflowListQuery['order']>;

/** URL state for the list: every key is optional and defaults are omitted. */
export type WorkflowListSearch = Readonly<{
  create?: true;
  publication?: 'live' | 'drafts';
  view?: Exclude<WorkflowView, 'active'>;
  sort?: Exclude<WorkflowSort, 'updated'>;
  query?: string;
  tagId?: string;
  folderId?: string;
  favoritesOnly?: 'true';
}>;

/** Complete replacements remain supported; independent patches use router-current search. */
export type WorkflowListSearchUpdate =
  WorkflowListSearch | ((current: WorkflowListSearch) => WorkflowListSearch);

export const WORKFLOW_ORDER_BY_SORT: Readonly<
  Record<WorkflowSort, WorkflowListOrder>
> = { updated: 'updated_desc', created: 'created_asc' };

/** Tolerant search parsing: unknown or malformed values fall back to defaults. */
export function parseWorkflowListSearch(search: unknown): WorkflowListSearch {
  const read = (name: string): unknown =>
    typeof search === 'object' && search !== null
      ? Reflect.get(search, name)
      : undefined;
  const create = read('create');
  const view = read('view');

  const sort = read('sort');
  const filters: Record<string, unknown> = {};
  for (const key of ['query', 'tagId', 'folderId', 'favoritesOnly'] as const) {
    const raw = read(key);
    // The router JSON-decodes URL scalars. HTTP inputs remain strict.
    const isScalarQuery =
      key === 'query' &&
      (typeof raw === 'boolean' ||
        (typeof raw === 'number' && Number.isFinite(raw)));
    const value = isScalarQuery ? String(raw) : raw;
    const parsed = workflowOrganizationListQuerySchema.shape[key].safeParse(
      key === 'favoritesOnly' && raw === true ? 'true' : (value ?? undefined),
    );
    if (parsed.success && parsed.data !== undefined && value !== '')
      // Preserve typing spaces in URL state; transport normalizes the query.
      filters[key] = key === 'query' ? value : parsed.data;
  }
  const opensCreation =
    create === true || create === 'true' || create === 1 || create === '1';
  return {
    ...(opensCreation ? { create: true as const } : {}),
    ...publicationFilter(read('publication')),
    ...(view === 'archived' || view === 'all' ? { view } : {}),
    ...(sort === 'created' ? { sort } : {}),
    ...filters,
  };
}

function publicationFilter(
  publication: unknown,
): Pick<WorkflowListSearch, 'publication'> {
  return publication === 'live' || publication === 'drafts'
    ? { publication }
    : {};
}

/** Applies a change to the list's URL state, omitting default values. */
export function updateWorkflowListSearch(
  current: WorkflowListSearch,
  change: Readonly<{
    create?: boolean;
    publication?: WorkflowListSearch['publication'] | null;
    view?: WorkflowView;
    sort?: WorkflowSort;
    query?: string | null;
    tagId?: string | null;
    folderId?: string | null;
    favoritesOnly?: 'true' | null;
  }>,
): WorkflowListSearch {
  const create = change.create ?? current.create ?? false;
  const view = change.view ?? current.view ?? 'active';
  const sort = change.sort ?? current.sort ?? 'updated';
  return {
    ...parseWorkflowListSearch({ ...current, ...change }),
    ...(create ? { create: true as const } : {}),
    ...(view === 'active' ? {} : { view }),
    ...(sort === 'updated' ? {} : { sort }),
  };
}

export const clearWorkflowListFilters = {
  view: 'active',
  publication: null,
  query: null,
  tagId: null,
  folderId: null,
  favoritesOnly: null,
} as const;

/** No view, name, tag, folder or favorites filter: every active workflow. */
export function isUnfilteredWorkflowList(search: WorkflowListSearch): boolean {
  return (
    search.view === undefined &&
    search.publication === undefined &&
    search.query === undefined &&
    search.tagId === undefined &&
    search.folderId === undefined &&
    search.favoritesOnly === undefined
  );
}

const STATE_WORDS: ReadonlyMap<string, Readonly<[string, string]>> = new Map([
  ['Live', ['live', 'live']],
  ['Paused', ['paused', 'paused']],
  ['Starting', ['starting', 'starting']],
  ['Stopping', ['stopping', 'stopping']],
  ['Degraded', ['degraded', 'degraded']],
  ['Error', ['with an error', 'with errors']],
  ['Draft', ['draft', 'drafts']],
]);

export type WorkflowStateCount = Readonly<{
  label: string;
  tone: StatusTone;
  count: number;
}>;

/**
 * Counts of non-archived workflows by state for the header line, e.g.
 * "9 live", "2 drafts". Archived workflows are counted by the view toggle.
 */
export function countWorkflowStates(
  workflows: readonly WorkflowSummary[],
): readonly WorkflowStateCount[] {
  const counts = new Map<string, WorkflowStateCount>();
  for (const workflow of workflows) {
    const state = describeWorkflowState(workflow);
    const words = STATE_WORDS.get(state.label);
    if (workflow.lifecycleStatus === 'archived' || words === undefined)
      continue;
    const count = (counts.get(state.label)?.count ?? 0) + 1;
    counts.set(state.label, {
      tone: state.tone,
      count,
      label: pluralWord(count, words[0], words[1]),
    });
  }
  return [...STATE_WORDS.keys()].flatMap((label) => {
    const entry = counts.get(label);
    return entry === undefined ? [] : [entry];
  });
}
