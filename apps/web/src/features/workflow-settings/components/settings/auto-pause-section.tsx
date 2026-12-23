import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import type { WorkflowAutoPauseSettings } from '@pertexo/contracts';
import { useQuery } from '@tanstack/react-query';
import { SettingDetails } from './details';
import { SettingActions, SettingRow } from '@/components/patterns/settings/row';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ProgressButton } from '@/components/ui/progress-button';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import { useNotifications } from '@/components/ui/use-notifications';
import { workflowAutoPauseQueryOptions } from '../../data/auto-pause.queries';
import { useAutoPauseCommand } from '../../data/mutations/use-auto-pause-command';
import { QueryView } from '@/components/patterns/states/query-view';
import { settingsReadFailure } from '../settings-read-failure';
import { type Scope, CommandProblem } from './auto-pause-fields';
import { thresholdError } from '../../model/auto-pause-input';
import { whoCan } from '@/features/workspaces/public';
function WorkflowRule({
  settings,
  scope,
}: Readonly<{
  settings: WorkflowAutoPauseSettings;
  scope: Scope;
}>) {
  const [draft, setDraft] = useState<
    Readonly<{
      enabled: boolean;
      threshold: string;
      revision: number;
    }>
  >();
  const storedThreshold =
    settings.thresholdOverride === null
      ? ''
      : String(settings.thresholdOverride);
  const current = draft ?? {
    enabled: settings.enabled,
    threshold: storedThreshold,
    revision: settings.settingsRevision,
  };
  const changed =
    current.enabled !== settings.enabled ||
    current.threshold.trim() !== storedThreshold;
  const validation = useFieldValidation<'threshold'>();
  const command = useAutoPauseCommand(
    scope.apiClient,
    scope.userId,
    scope.workspace.id,
  );
  const notifications = useNotifications();
  async function save() {
    if (
      !validation.submit({
        threshold: thresholdError({ value: current.threshold, optional: true }),
      })
    )
      return;
    const saved = await command.send({
      kind: 'workflow',
      workflowId: scope.workflowId,
      body: {
        enabled: current.enabled,
        thresholdOverride:
          current.threshold.trim() === '' ? null : Number(current.threshold),
        expectedSettingsRevision:
          command.problem !== undefined
            ? settings.settingsRevision
            : current.revision,
      },
    });
    if (saved) {
      setDraft(undefined);
      notifications.success({ title: 'Auto-pause settings saved' });
    }
  }
  return (
    <form
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label className="flex items-center justify-between gap-4 text-sm">
        Auto-pause for this workflow
        <Switch
          name="autoPauseEnabled"
          checked={current.enabled}
          disabled={command.pending}
          onCheckedChange={(enabled) => {
            setDraft({ ...current, enabled });
          }}
        />
      </label>
      <LabelledField
        id="workflow-auto-pause-threshold"
        label="Pause after failures in a row"
        description={`Leave blank for the workspace default, ${String(settings.workspaceThreshold)}.`}
        error={validation.error('threshold')}
      >
        {(control) => (
          <Input
            {...control}
            name="thresholdOverride"
            autoComplete="off"
            ref={validation.register('threshold')}
            inputMode="numeric"
            value={current.threshold}
            placeholder="Default"
            disabled={command.pending}
            onChange={(event) => {
              setDraft({ ...current, threshold: event.target.value });
              validation.change(
                'threshold',
                thresholdError({ value: event.target.value, optional: true }),
              );
            }}
          />
        )}
      </LabelledField>
      <CommandProblem command={command} />
      <SettingActions>
        <ProgressButton
          type="submit"
          variant="outline"
          pending={command.pending}
          pendingLabel="Saving…"
          disabled={!changed && command.problem === undefined}
        >
          Save auto-pause rule
        </ProgressButton>
      </SettingActions>
    </form>
  );
}
/** The workflow's rule in words. */
function ruleSummary(settings: WorkflowAutoPauseSettings) {
  if (!settings.enabled)
    return (
      <>
        <b>Off.</b> Repeated failures won’t pause this workflow.
      </>
    );
  return (
    <>
      Triggers <b>pause after {settings.effectiveThreshold}</b> failures in a
      row
      {settings.thresholdOverride === null ? ', the workspace default.' : '.'}
    </>
  );
}
export function AutoPauseSection(scope: Scope) {
  const query = useQuery(
    workflowAutoPauseQueryOptions(
      scope.apiClient,
      scope.userId,
      scope.workspace.id,
      scope.workflowId,
    ),
  );
  const canManageWorkspace =
    scope.workspace.capabilities.includes('workspace:manage');
  const canUpdate = scope.workspace.capabilities.includes('workflow:update');
  return (
    <SettingRow
      title="Automatic pause"
      description="When repeated failures should pause workflow triggers."
    >
      <QueryView
        query={query}
        resource="The auto-pause rule"
        failure={settingsReadFailure}
      >
        {(settings) => (
          <>
            <SettingDetails
              summary={
                <>
                  {ruleSummary(settings)}
                  {canUpdate ? null : ' Your role can’t change this rule.'}
                </>
              }
              editor={
                canUpdate ? (
                  <WorkflowRule settings={settings} scope={scope} />
                ) : undefined
              }
              rules={
                <>
                  <p>
                    Runs already going finish, and manual runs and replays still
                    work while triggers are paused.
                  </p>
                  <p>
                    HTTP Polling also pauses after repeated failed checks.
                    Confirmed authentication loss pauses triggers immediately.
                  </p>
                  <p>
                    A change applies from the next failure, without publishing.
                    It never resumes a workflow that has already paused.
                  </p>
                </>
              }
            />
            {settings.pauseEvidence?.kind !== 'poll' ? null : (
              <Link
                to="/w/$workspaceId/workflows/$workflowId/triggers"
                params={{
                  workspaceId: scope.workspace.id,
                  workflowId: scope.workflowId,
                }}
                hash={settings.pauseEvidence.triggerId}
                className="inline-link text-sm"
              >
                Polling trigger that caused the pause
              </Link>
            )}
            <p className="text-sm text-muted-foreground">
              Workspace default: {String(settings.workspaceThreshold)} failures
              in a row.{' '}
              {canManageWorkspace ? (
                <Link
                  to="/w/$workspaceId/settings"
                  params={{ workspaceId: scope.workspace.id }}
                  className="inline-link"
                >
                  Change it in General
                </Link>
              ) : (
                <>Only workspace {whoCan('workspace:manage')} can change it.</>
              )}
            </p>
          </>
        )}
      </QueryView>
    </SettingRow>
  );
}
