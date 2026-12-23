import type { ReactNode } from 'react';
import type { WorkflowSummary } from '@pertexo/contracts';
import { PlusIcon } from 'lucide-react';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderMeta,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { pluralWord } from '@/lib/format/count';
import { FORMAT_LOCALE } from '@/lib/format/locale';

/**
 * The list's one primary action. Its N shortcut shows on hover, not as an
 * unexplained letter inside the button.
 */
export function NewWorkflowButton({
  onClick,
}: Readonly<{ onClick: () => void }>) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="primary"
            aria-keyshortcuts="N"
            onClick={onClick}
          />
        }
      >
        <PlusIcon aria-hidden="true" data-icon="inline-start" />
        New workflow
      </TooltipTrigger>
      <TooltipContent className="flex items-center gap-1.5">
        Shortcut <Kbd>N</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Title, a mono line counting loaded workflows ("+" while more pages
 * exist, since counts cover only what's loaded) and the page's `actions`,
 * e.g. `<NewWorkflowButton />`.
 */
export function WorkflowListHeader({
  workflows,
  loading,
  hasMore,
  actions,
  workspaceName,
  onClearFilters,
}: Readonly<{
  workflows: readonly WorkflowSummary[];
  loading: boolean;
  hasMore: boolean;
  workspaceName: string;
  actions?: ReactNode;
  /** Set while filters narrow the list; the count then says so. */
  onClearFilters: (() => void) | undefined;
}>) {
  const more = hasMore ? '+' : '';
  const total = workflows.length;
  const filtered = onClearFilters !== undefined;
  // "1+" is more than one.
  const count = hasMore ? total + 1 : total;
  const nothingToCount = total === 0 && !hasMore && !filtered;
  return (
    <PageHeader>
      <div className="min-w-0">
        <PageHeaderTitle>Workflows</PageHeaderTitle>
        <PageHeaderMeta className="min-h-4">
          {loading ? <Skeleton className="h-3 w-56 max-w-full" /> : null}
          {loading || nothingToCount ? null : (
            <span className="truncate" title={workspaceName}>
              <b className="font-semibold text-foreground">
                {total.toLocaleString(FORMAT_LOCALE)}
                {more}
              </b>{' '}
              {pluralWord(count, 'workflow')} in {workspaceName}
              {filtered
                ? ` ${pluralWord(count, 'matches', 'match')} your filters`
                : null}
            </span>
          )}
          {/* On the line that is always there, so filtering moves nothing. */}
          {filtered ? (
            <span className="font-sans">
              <Button
                type="button"
                variant="link"
                size="sm"
                className="min-h-0"
                onClick={onClearFilters}
              >
                Clear filters
              </Button>
            </span>
          ) : null}
        </PageHeaderMeta>
      </div>
      {actions === undefined ? null : (
        <PageHeaderActions>{actions}</PageHeaderActions>
      )}
    </PageHeader>
  );
}
