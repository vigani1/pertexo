import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { DownloadIcon, HistoryIcon, SearchXIcon } from 'lucide-react';
import type { AccessibleWorkspace, AuditFilter } from '@pertexo/contracts';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { RecentLog } from '@/components/patterns/lists/recent-log';
import { Disclosure } from '@/components/ui/disclosure';
import { formatCount } from '@/lib/format/count';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { GovernanceSettings } from '../components/governance-settings';
import { AuditDayNavigation, AuditFilters } from '../components/audit-filters';
import { AuditEntry } from '../components/audit-entry';
import {
  auditQueryOptions,
  governanceQueryOptions,
} from '../data/audit.queries';
import type { GovernanceScope } from '../data/audit.api';
import { useAuditExport } from '../data/audit-export';
import { auditActionWords } from '../model/audit-ledger';
import { whoCan } from '@/features/workspaces/public';

/** Who changed what, read as sentences, newest first and grouped by day. */
export function AuditPage({
  scope,
  workspace,
  filters,
  onFilter,
}: Readonly<{
  scope: GovernanceScope;
  workspace: AccessibleWorkspace;
  filters: AuditFilter;
  onFilter: (filters: AuditFilter) => void;
}>) {
  const allowed = workspace.capabilities.includes('audit:read');
  const events = useInfiniteQuery({
    ...auditQueryOptions(scope, filters),
    enabled: allowed,
  });
  const settings = useQuery({
    ...governanceQueryOptions(scope),
    enabled: allowed,
  });
  const auditExport = useAuditExport(scope);
  const downloadError = auditExport.error;
  if (!allowed)
    return (
      <div className="list-page">
        <PageHeader>
          <PageHeaderTitle>Audit log</PageHeaderTitle>
        </PageHeader>
        <Notice>
          Only workspace {whoCan('audit:read')} can read the audit log.
        </Notice>
      </div>
    );
  const entries = events.data?.pages.flatMap((page) => page.items);
  const actionWords =
    filters.action === undefined ? undefined : auditActionWords(filters.action);
  const narrowed = Object.keys(filters).length > 0;
  return (
    <div className="list-page">
      <PageHeader>
        <div className="min-w-0">
          <PageHeaderTitle>Audit log</PageHeaderTitle>
          <PageHeaderDescription className="wrap-anywhere">
            Who changed what in {workspace.name}.
            {settings.data === undefined
              ? null
              : ` Events are kept for ${formatCount(settings.data.auditRetentionDays, 'day')}.`}
          </PageHeaderDescription>
        </div>
        <PageHeaderActions>
          <Button
            type="button"
            variant="outline"
            title="Up to 100,000 matching events as a file"
            onClick={() => {
              auditExport.start(filters);
            }}
          >
            <DownloadIcon aria-hidden="true" data-icon="inline-start" />
            {narrowed ? 'Export these events' : 'Export'}
          </Button>
        </PageHeaderActions>
      </PageHeader>
      {downloadError === undefined ? null : (
        <Notice tone="warning">{downloadError}</Notice>
      )}
      <AuditFilters
        filters={filters}
        {...(actionWords === undefined ? {} : { actionWords })}
        onApply={onFilter}
      />
      <RecentLog
        headingLevel="h2"
        query={events}
        items={entries}
        itemKey={(event) => event.id}
        dayOf={(event) => event.occurredAt}
        renderItem={(event) => (
          <AuditEntry
            workspaceId={workspace.id}
            event={event}
            onOnlyAction={(action) => {
              onFilter({ ...filters, action });
            }}
            onOnlyTarget={(targetType, targetId) => {
              onFilter({ ...filters, targetType, targetId });
            }}
          />
        )}
        copy={{
          title: 'Events',
          subject: 'audit events',
          loadMoreLabel: 'Load older events',
          empty: (
            <NoAuditEvents
              onClearFilters={
                narrowed
                  ? () => {
                      onFilter({});
                    }
                  : undefined
              }
            />
          ),
        }}
      />
      <AuditDayNavigation filters={filters} onApply={onFilter} />
      {/* Below the log and only once it has loaded, so the settings never
          appear first and then get pushed down by arriving events. */}
      {events.isPending ? null : (
        <Disclosure summary="Governance settings">
          <GovernanceSettings scope={scope} workspace={workspace} />
        </Disclosure>
      )}
    </div>
  );
}

function NoAuditEvents({
  onClearFilters,
}: Readonly<{
  /** Set when filters are what hides the events. */
  onClearFilters: (() => void) | undefined;
}>) {
  if (onClearFilters === undefined)
    return (
      <Empty>
        <EmptyMedia>
          <HistoryIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Nothing has changed yet</EmptyTitle>
        <EmptyDescription>
          Publishing, sign-ins and changes to people, connections and settings
          appear here.
        </EmptyDescription>
      </Empty>
    );
  return (
    <Empty>
      <EmptyMedia>
        <SearchXIcon aria-hidden="true" />
      </EmptyMedia>
      <EmptyTitle>No events match these filters</EmptyTitle>
      <EmptyDescription>Widen the dates or clear the filters.</EmptyDescription>
      <EmptyActions>
        <Button type="button" variant="outline" onClick={onClearFilters}>
          Clear filters
        </Button>
      </EmptyActions>
    </Empty>
  );
}
