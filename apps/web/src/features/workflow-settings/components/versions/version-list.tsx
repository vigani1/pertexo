import type { WorkflowDraftAttributionResponse } from '@pertexo/contracts';
import { formatCount } from '@/lib/format/count';
import { memberAttributionLabel } from '@/lib/format/member-attribution';
import { Link } from '@tanstack/react-router';
import {
  DetailRowControl,
  Row,
  RowList,
} from '@/components/patterns/lists/row';
import { RuleHeading } from '@/components/patterns/lists/rule-heading';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { formatDateTime, formatMoment } from '@/lib/format/time';
import type { HistoryVersion } from '../../model/versions/history';

/**
 * The draft, then every published version, newest first. Choosing a version
 * shows it beside the list; the draft opens in Build.
 */
export function VersionList({
  versions,
  liveVersionId,
  liveLabel,
  selectedId,
  onSelect,
  draftLink,
  draft,
  changeCount,
}: Readonly<{
  versions: readonly HistoryVersion[];
  liveVersionId: string | null;
  liveLabel: string;
  selectedId: string | undefined;
  onSelect: (version: HistoryVersion) => void;
  draftLink: Readonly<{ workspaceId: string; workflowId: string }>;
  draft: WorkflowDraftAttributionResponse | undefined;
  changeCount?: number | undefined;
}>) {
  return (
    <nav aria-label="Versions" className="flex flex-col">
      <RuleHeading count={versions.length}>Versions</RuleHeading>
      <RowList className="mt-2">
        <DraftVersionRow
          draft={draft}
          changeCount={changeCount}
          draftLink={draftLink}
          previousVersionNumber={versions[0]?.versionNumber}
        />
        {versions.map((version) => {
          const live = version.id === liveVersionId;
          const selected = version.id === selectedId;
          return (
            <Row key={version.id} selected={selected} frame="bare">
              <DetailRowControl
                type="button"
                aria-current={selected ? 'true' : undefined}
                onClick={() => {
                  onSelect(version);
                }}
              >
                <StatusMark tone={live ? 'success' : 'off'} display="mark" />
                <span className="min-w-0">
                  <span className="block text-lead font-semibold">
                    v{String(version.versionNumber)}
                    {live ? ' ' : null}
                    {live ? (
                      <span className="ml-1 text-meta font-normal text-subtle-foreground">
                        {liveLabel.toLowerCase()}
                      </span>
                    ) : null}
                  </span>
                  <span className="block truncate text-meta text-subtle-foreground">
                    <time
                      dateTime={version.publishedAt}
                      title={formatDateTime(version.publishedAt)}
                    >
                      {formatMoment(version.publishedAt)}
                    </time>{' '}
                    · {memberAttributionLabel(version.publishedBy)}
                  </span>
                </span>
              </DetailRowControl>
            </Row>
          );
        })}
      </RowList>
    </nav>
  );
}

export function DraftVersionRow({
  draft,
  draftLink,
  previousVersionNumber,
  changeCount,
}: Readonly<{
  draft: WorkflowDraftAttributionResponse | undefined;
  changeCount?: number | undefined;
  draftLink: Readonly<{ workspaceId: string; workflowId: string }>;
  previousVersionNumber?: number | undefined;
}>) {
  const unchanged = changeCount === 0;
  return (
    <Row frame="bare">
      <DetailRowControl
        render={
          <Link to="/w/$workspaceId/workflows/$workflowId" params={draftLink} />
        }
      >
        <StatusMark tone="neutral" display="mark" />
        <span className="min-w-0">
          <span className="block text-lead font-semibold">
            Draft
            {previousVersionNumber === undefined || unchanged ? null : (
              <>
                {' '}
                <span className="ml-1 text-meta font-normal text-subtle-foreground">
                  becomes v{String(previousVersionNumber + 1)}
                </span>
              </>
            )}
          </span>
          <span className="block text-meta text-subtle-foreground">
            {unchanged ? 'Nothing to publish · ' : null}
            {changeCount === undefined || unchanged
              ? null
              : `${formatCount(changeCount, 'unpublished change')} · `}
            {draft === undefined ? (
              'Edit it in Build, then publish'
            ) : (
              <>
                Saved{' '}
                <time
                  dateTime={draft.updatedAt}
                  title={formatDateTime(draft.updatedAt)}
                >
                  {formatMoment(draft.updatedAt)}
                </time>{' '}
                by {memberAttributionLabel(draft.updatedBy)}
              </>
            )}
          </span>
        </span>
      </DetailRowControl>
    </Row>
  );
}
