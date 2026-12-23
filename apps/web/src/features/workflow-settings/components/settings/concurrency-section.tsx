import { useConcurrencyReadScope } from '../../data/concurrency.queries';
import { OverflowPicker } from './concurrency-overflow';
import { SkipHistory } from './concurrency-history';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type {
  AccessibleWorkspace,
  WorkflowConcurrencySettings,
} from '@pertexo/contracts';
import { SettingDetails } from './details';
import { SettingActions, SettingRow } from '@/components/patterns/settings/row';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import { useNotifications } from '@/components/ui/use-notifications';
import type { ApiClient } from '@/lib/api/client';
import { formatDateTime } from '@/lib/format/time';
import { concurrencyQueryOptions } from '../../data/concurrency.queries';
import { useConcurrencyCommand } from '../../data/mutations/use-concurrency-command';
import { QueryView } from '@/components/patterns/states/query-view';
import { settingsReadFailure } from '../settings-read-failure';
import { formatCount } from '@/lib/format/count';
type Scope = Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  workflowId: string;
}>;
function limitError(
  value: string,
  settings: WorkflowConcurrencySettings,
): string | undefined {
  if (value.trim() === '') return undefined;
  if (
    settings.workspacePolicyState !== 'active' ||
    settings.workspaceActiveRunLimit === null
  )
    return 'An active workspace execution allowance is required to set a limit. You can still remove the workflow limit.';
  return /^\d+$/u.test(value) &&
    Number(value) >= 1 &&
    Number(value) <= settings.workspaceActiveRunLimit
    ? undefined
    : `Enter a whole number from 1 to ${String(settings.workspaceActiveRunLimit)}.`;
}
function ConcurrencyProblem({
  command,
}: Readonly<{
  command: ReturnType<typeof useConcurrencyCommand>;
}>) {
  if (command.problem === undefined) return null;
  return <Notice tone="destructive">{command.problem}</Notice>;
}
function ConcurrencyEditor({
  settings,
  scope,
}: Readonly<{
  settings: WorkflowConcurrencySettings;
  scope: Scope;
}>) {
  const [draft, setDraft] = useState<
    Readonly<{
      value: string;
      revision: number;
      overflow: 'queue' | 'skip';
    }>
  >();
  const storedLimit = settings.limit === null ? '' : String(settings.limit);
  const current = draft ?? {
    value: storedLimit,
    revision: settings.revision,
    overflow: settings.overflow,
  };
  const changed =
    current.value.trim() !== storedLimit ||
    current.overflow !== settings.overflow;
  const validation = useFieldValidation<'limit'>();
  const command = useConcurrencyCommand(
    scope.apiClient,
    scope.userId,
    scope.workspace.id,
    scope.workflowId,
  );
  const notifications = useNotifications();
  const canUpdate =
    scope.workspace.status === 'active' &&
    scope.workspace.capabilities.includes('workflow:update');
  const saved = () => {
    setDraft(undefined);
    notifications.success({ title: 'Concurrency settings saved' });
  };
  async function submit() {
    if (
      !canUpdate ||
      !validation.submit({ limit: limitError(current.value, settings) })
    )
      return;
    if (
      await command.send({
        overflow: current.overflow,
        limit: current.value.trim() === '' ? null : Number(current.value),
        expectedRevision:
          command.problem !== undefined ? settings.revision : current.revision,
      })
    )
      saved();
  }
  return (
    <form
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <LabelledField
          id="workflow-concurrency-limit"
          label="Limit"
          error={validation.error('limit')}
        >
          {(control) => (
            <Input
              {...control}
              ref={validation.register('limit')}
              name="concurrencyLimit"
              inputMode="numeric"
              placeholder="No limit"
              autoComplete="off"
              value={current.value}
              disabled={command.pending}
              onChange={(event) => {
                setDraft({
                  value: event.target.value,
                  revision: current.revision,
                  overflow: current.overflow,
                });
                validation.change(
                  'limit',
                  limitError(event.target.value, settings),
                );
              }}
            />
          )}
        </LabelledField>
        <OverflowPicker
          value={current.overflow}
          disabled={command.pending}
          onChange={(overflow) => {
            setDraft({ ...current, overflow });
          }}
        />
      </div>
      <ConcurrencyProblem command={command} />
      <SettingActions>
        <ProgressButton
          type="submit"
          variant="outline"
          pending={command.pending}
          pendingLabel="Saving…"
          disabled={!changed && command.problem === undefined}
        >
          Save concurrency limit
        </ProgressButton>
      </SettingActions>
    </form>
  );
}
/** The limit in words: how many at once and what happens to the rest. */
function limitSummary(settings: WorkflowConcurrencySettings) {
  const workspaceLimit =
    settings.workspacePolicyState === 'active'
      ? settings.workspaceActiveRunLimit
      : null;
  if (settings.limit === null)
    return (
      <>
        <b>No limit</b> of its own.{' '}
        {workspaceLimit === null
          ? 'Workspace limits still apply.'
          : `The workspace runs up to ${String(workspaceLimit)} at once.`}
      </>
    );
  return (
    <>
      Up to <b>{formatCount(settings.limit, 'run')}</b> at once.{' '}
      {settings.overflow === 'queue' ? (
        <>
          Extra events <b>wait their turn</b>.
        </>
      ) : (
        <>
          Extra trigger events are <b>skipped</b>; manual starts are refused.
        </>
      )}
    </>
  );
}
function ConcurrencyPolicy({
  settings,
  scope,
  canUpdate,
}: Readonly<{
  settings: WorkflowConcurrencySettings;
  scope: Scope;
  canUpdate: boolean;
}>) {
  return (
    <div className="flex flex-col gap-5">
      <SettingDetails
        summary={
          <>
            {limitSummary(settings)}
            {canUpdate
              ? null
              : ' Your role or the workspace’s state doesn’t allow changing it.'}
          </>
        }
        editor={
          canUpdate ? (
            <ConcurrencyEditor settings={settings} scope={scope} />
          ) : undefined
        }
        rules={
          <>
            <p>
              Queue makes extra events wait. Skip drops extra trigger events and
              refuses manual starts.
            </p>
            <p>
              Running and waiting runs, plus starts already reserved, take a
              place across every published version. Calls and draft tests always
              queue.
            </p>
            <p>
              Runs start in the order they arrived; when they finish, and what
              they change elsewhere, can differ. Lowering the limit doesn’t stop
              runs already going, and pausing triggers doesn’t pause runs
              already accepted.
            </p>
            <p>
              As of{' '}
              <time dateTime={settings.asOf} title={settings.asOf}>
                {formatDateTime(settings.asOf)}
              </time>
              .{' '}
              {settings.workspacePolicyState === 'active' &&
              settings.workspaceActiveRunLimit !== null
                ? `The workspace allows ${String(settings.workspaceActiveRunLimit)} active runs.`
                : 'The workspace has no active run allowance, so only removing the limit is possible.'}
            </p>
          </>
        }
      />
      <SkipHistory items={settings.recentSkips ?? []} />
    </div>
  );
}
export function ConcurrencySection(scope: Scope) {
  const canRead = scope.workspace.capabilities.includes('workflow:read');
  useConcurrencyReadScope(
    scope.userId,
    scope.workspace.id,
    scope.workflowId,
    canRead,
  );
  const query = useQuery({
    ...concurrencyQueryOptions(
      scope.apiClient,
      scope.userId,
      scope.workspace.id,
      scope.workflowId,
    ),
    enabled: canRead,
  });
  const canUpdate =
    scope.workspace.status === 'active' &&
    scope.workspace.capabilities.includes('workflow:update');
  return (
    <SettingRow
      title="Runs at once"
      description="How many runs of this workflow can go at once."
    >
      {canRead ? (
        <QueryView
          query={query}
          resource="The concurrency settings"
          failure={settingsReadFailure}
        >
          {(settings) => (
            <ConcurrencyPolicy
              settings={settings}
              scope={scope}
              canUpdate={canUpdate}
            />
          )}
        </QueryView>
      ) : (
        <p className="text-sm text-muted-foreground">
          Your role can’t read these settings.
        </p>
      )}
    </SettingRow>
  );
}
