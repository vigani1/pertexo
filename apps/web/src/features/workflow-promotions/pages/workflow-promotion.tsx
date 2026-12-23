import { holdsCapability } from '@/features/workspaces/workspaces-routing.public';
import { isWorkspaceBrowsable } from '@/features/workspaces/public';
import {
  usePromotionApply,
  usePromotionReview,
} from '../data/promotions.mutations';
import { QueryView } from '@/components/patterns/states/query-view';
import { PromotionActionFields } from '../components/promotion-action-fields';
import { PromotionCommandFeedback } from '../components/command-feedback';
import {
  promotionReviewIsCurrent,
  promotionActionLabel,
  promotionCanApply,
} from '../model/promotion-review';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type {
  AccessibleWorkspace,
  WorkflowPromotionMode,
  WorkflowPromotionSettings,
  WorkflowPromotionPreviewRequest,
} from '@pertexo/contracts';
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { SettingActions, SettingRow } from '@/components/patterns/settings/row';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/patterns/notices/inline-notice';

import { ProgressButton } from '@/components/ui/progress-button';
import type { PromotionScope } from '../data/promotions.api';
import { promotionSettingsQuery } from '../data/promotions.queries';
import { promotionSelections } from '../model/search';
import { PromotionTarget } from '../components/promotion-target';
import { PromotionLink } from '../components/workspace-promotion-link';
import { PromotionSelection } from '../components/promotion-selection';
import { PromotionConfirmation } from '../components/promotion-confirmation';
import { PromotionResult } from '../components/promotion-result';
import { PromotionHistory } from '../components/promotion-history';

interface PromotionPageProps {
  scope: PromotionScope;
  workspace: AccessibleWorkspace;
  selected?: string;
  onSelect: (selections: WorkflowPromotionPreviewRequest['selections']) => void;
}

export function WorkflowPromotionPage({
  scope,
  workspace,
  selected,
  onSelect,
}: PromotionPageProps) {
  const allowed = canReadPromotion(workspace);
  const paused = workspace.status !== 'active';
  const settings = useQuery({
    ...promotionSettingsQuery(scope),
    enabled: allowed,
  });
  const selections = promotionSelections(selected);
  const [mode, setMode] = useState<WorkflowPromotionMode>('draft');
  const [note, setNote] = useState('');
  const [acknowledged, setAcknowledged] = useState<readonly string[]>([]);
  const review = usePromotionReview(scope);
  const command = usePromotionApply(scope, () => {
    review.reset();
    setAcknowledged([]);
  });
  const locked = command.pending || command.uncertain;
  const busy = locked || review.isPending;
  const compatibleReview = promotionReviewIsCurrent({
    review: command.needsReview ? undefined : review.data,
    context: review.variables,
    settings: settings.data,
    selections,
    mode,
  });
  const ready = promotionCanApply({
    review: review.data,
    current: compatibleReview,
    acknowledged,
    mode,
    note,
    completed: command.data !== undefined,
  });
  function clearReview() {
    if (locked) return;
    review.reset();
    command.reset();
    setAcknowledged([]);
  }
  if (!allowed) return <PromotionUnavailable />;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PromotionHeader />
      <QueryView query={settings} resource="Promotion settings">
        {(snapshot) => (
          <>
            <LinkedPromotionTarget
              scope={scope}
              workspaceName={workspace.name}
              snapshot={snapshot}
              disabled={busy || paused}
              onChange={clearReview}
            />
            {snapshot.target?.status === 'available' && !paused ? (
              <SettingRow
                layout="section"
                title={`Promote to ${snapshot.target.name}`}
                description="Choose the workflows and the published version of each. You see what changes there before anything is copied."
              >
                <PromotionSelection
                  scope={scope}
                  selections={selections}
                  locked={busy}
                  onChange={(next) => {
                    clearReview();
                    onSelect(next);
                  }}
                />
                <PromotionActionFields
                  mode={mode}
                  note={note}
                  disabled={busy}
                  requireApproval={snapshot.target.requireApproval}
                  onMode={(value) => {
                    clearReview();
                    setMode(value);
                  }}
                  onNote={setNote}
                />
                <SettingActions>
                  <ProgressButton
                    pending={review.isPending}
                    pendingLabel="Reviewing…"
                    variant={review.data === undefined ? 'primary' : 'outline'}
                    disabled={busy || selections.length === 0}
                    onClick={() => {
                      setAcknowledged([]);
                      command.reset();
                      review.mutate({
                        body: { selections, mode },
                        linkRevision: snapshot.revision,
                      });
                    }}
                  >
                    {command.needsReview ? 'Review again' : 'Review promotion'}
                  </ProgressButton>
                </SettingActions>
                <PromotionConfirmation
                  review={command.needsReview ? undefined : review.data}
                  current={compatibleReview}
                  acknowledged={acknowledged}
                  locked={busy}
                  onAcknowledge={(id, checked) => {
                    setAcknowledged((current) =>
                      checked
                        ? [...current, id]
                        : current.filter((value) => value !== id),
                    );
                  }}
                  renderAction={(reviewed) => (
                    <PromotionApplyAction
                      command={command}
                      fingerprint={reviewed.fingerprint}
                      mode={mode}
                      note={note}
                      selections={selections}
                      acknowledged={acknowledged}
                      disabled={busy || !ready}
                    />
                  )}
                />
                <PromotionCommandFeedback
                  command={command}
                  retryLabel="Retry same promotion"
                  reviewFailure={review.isError ? review.error : undefined}
                  recoveryTargetId={
                    command.needsReview ||
                    (compatibleReview && review.data?.compatible === false)
                      ? snapshot.target.workspaceId
                      : undefined
                  }
                />
                {command.data === undefined ? null : (
                  <PromotionResult result={command.data} />
                )}
              </SettingRow>
            ) : null}
            <PromotionHistory scope={scope} />
          </>
        )}
      </QueryView>
    </div>
  );
}

function PromotionHeader() {
  return (
    <PageHeader>
      <div className="min-w-0">
        <PageHeaderTitle>Promotion</PageHeaderTitle>
        <PageHeaderDescription>
          Copy published workflows from this workspace to a linked one, such as
          from testing to production.
        </PageHeaderDescription>
      </div>
    </PageHeader>
  );
}

function PromotionUnavailable() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PromotionHeader />
      <Notice>Promotion needs edit access in an active workspace.</Notice>
    </div>
  );
}

function PromotionApplyAction({
  command,
  fingerprint,
  mode,
  note,
  selections,
  acknowledged,
  disabled,
}: Readonly<{
  command: ReturnType<typeof usePromotionApply>;
  fingerprint: string;
  mode: WorkflowPromotionMode;
  note: string;
  selections: WorkflowPromotionPreviewRequest['selections'];
  acknowledged: readonly string[];
  disabled: boolean;
}>) {
  return (
    <SettingActions>
      <Button
        variant="primary"
        disabled={disabled}
        onClick={() => {
          void command.send({
            selections,
            mode,
            fingerprint: fingerprint,
            acknowledgeTargetChanges: [...acknowledged],
            ...(mode === 'request_approval' ? { note } : {}),
          });
        }}
      >
        {command.pending ? 'Applying…' : promotionActionLabel(mode)}
      </Button>
    </SettingActions>
  );
}

function LinkedPromotionTarget({
  scope,
  workspaceName,
  snapshot,
  disabled,
  onChange,
}: Readonly<{
  scope: PromotionScope;
  workspaceName: string;
  snapshot: WorkflowPromotionSettings;
  disabled: boolean;
  onChange: () => void;
}>) {
  return (
    <>
      <PromotionLink workspaceName={workspaceName} target={snapshot.target} />
      <SettingRow
        layout="section-fields"
        title="Linked workspaces"
        description="Send reviewed workflows from here to another workspace, such as production. Values and secrets stay where they are."
      >
        <PromotionTarget
          scope={scope}
          snapshot={snapshot}
          disabled={disabled}
          onChange={onChange}
        />
      </SettingRow>
    </>
  );
}

function canReadPromotion(workspace: AccessibleWorkspace): boolean {
  return (
    holdsCapability(workspace, 'workflow:update') &&
    isWorkspaceBrowsable(workspace)
  );
}
