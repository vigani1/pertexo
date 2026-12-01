import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { DownloadIcon } from 'lucide-react';
import type { AccessibleWorkspace, AuditFilter } from '@pertexo/contracts';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderMeta,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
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
  const [calendarRevision, resetCalendar] = useState(0);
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
      <div className="flex min-w-0 max-w-4xl flex-col gap-8">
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
    <div className="flex min-w-0 max-w-4xl flex-col gap-8">
      <PageHeader>
        <div className="min-w-0">
          <PageHeaderTitle>Audit log</PageHeaderTitle>
          <PageHeaderMeta>
            <span className="wrap-anywhere">
              Who changed what in {workspace.name}
            </span>
            {settings.data === undefined ? null : (
              <span>
                Events are kept for{' '}
                {formatCount(settings.data.auditRetentionDays, 'day')}.
              </span>
            )}
          </PageHeaderMeta>
        </div>
        <PageHeaderActions>
          <Button
            type="button"
            variant="outline"
            size="sm"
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
        key={filters.person ?? ''}
        filters={filters}
        calendarRevision={calendarRevision}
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
          empty: narrowed ? (
            <>
              <span>Nothing matches. Widen the dates or clear a filter.</span>{' '}
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => {
                  onFilter({});
                  resetCalendar((revision) => revision + 1);
                }}
              >
                Clear audit filters
              </Button>
            </>
          ) : (
            'Nothing has changed yet. Publishing, sign-ins and changes to people, connections and settings appear here.'
          ),
        }}
      />
      <AuditDayNavigation
        filters={filters}
        onApply={(next) => {
          onFilter(next);
          resetCalendar((revision) => revision + 1);
        }}
      />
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
