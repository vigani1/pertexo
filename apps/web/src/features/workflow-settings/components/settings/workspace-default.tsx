import { useState } from 'react';
import type { WorkspaceAutoPauseSettings } from '@pertexo/contracts';
import { useQuery } from '@tanstack/react-query';
import { SettingActions, SettingRow } from '@/components/patterns/settings/row';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ProgressButton } from '@/components/ui/progress-button';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import { useNotifications } from '@/components/ui/use-notifications';
import { workspaceAutoPauseQueryOptions } from '../../data/auto-pause.queries';
import { useAutoPauseCommand } from '../../data/mutations/use-auto-pause-command';
import { QueryView } from '@/components/patterns/states/query-view';
import { settingsReadFailure } from '../settings-read-failure';
import type { Scope } from './auto-pause-fields';
import { thresholdError } from '../../model/auto-pause-input';
import { CommandProblem } from './auto-pause-fields';
function WorkspaceDefaultForm({
  settings,
  scope,
}: Readonly<{
  settings: WorkspaceAutoPauseSettings;
  scope: Omit<Scope, 'workflowId'>;
}>) {
  const [draft, setDraft] = useState<
    Readonly<{
      threshold: string;
      revision: number;
    }>
  >();
  const current = draft ?? {
    threshold: String(settings.threshold),
    revision: settings.revision,
  };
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
        threshold: thresholdError({ value: current.threshold }),
      })
    )
      return;
    if (
      await command.send({
        kind: 'workspace',
        body: {
          threshold: Number(current.threshold),
          expectedRevision:
            command.problem !== undefined
              ? settings.revision
              : current.revision,
        },
      })
    ) {
      setDraft(undefined);
      notifications.success({ title: 'Workspace auto-pause default saved' });
    }
  }
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <LabelledField
        id="workspace-auto-pause-threshold"
        label="Workspace default"
        description="For every workflow without its own number. Enter 3 to 100."
        error={validation.error('threshold')}
      >
        {(control) => (
          <Input
            {...control}
            name="workspaceAutoPauseThreshold"
            autoComplete="off"
            ref={validation.register('threshold')}
            inputMode="numeric"
            value={current.threshold}
            disabled={command.pending}
            onChange={(event) => {
              setDraft({ ...current, threshold: event.target.value });
              validation.change(
                'threshold',
                thresholdError({ value: event.target.value }),
              );
            }}
          />
        )}
      </LabelledField>
      <SettingActions>
        <ProgressButton
          type="submit"
          pending={command.pending}
          pendingLabel="Saving…"
          variant="outline"
          disabled={
            current.threshold.trim() === String(settings.threshold) &&
            command.problem === undefined
          }
        >
          Save workspace default
        </ProgressButton>
      </SettingActions>
      <CommandProblem command={command} />
    </form>
  );
}
export function WorkspaceDefault({
  scope,
}: Readonly<{
  scope: Omit<Scope, 'workflowId'>;
}>) {
  const query = useQuery(
    workspaceAutoPauseQueryOptions(
      scope.apiClient,
      scope.userId,
      scope.workspace.id,
    ),
  );
  return (
    <QueryView
      query={query}
      resource="The workspace auto-pause default"
      failure={settingsReadFailure}
    >
      {(settings) => (
        <SettingRow
          title="Pause after repeated failures"
          description={`A workflow without its own number pauses after ${String(settings.threshold)} failures in a row.`}
        >
          <WorkspaceDefaultForm settings={settings} scope={scope} />
        </SettingRow>
      )}
    </QueryView>
  );
}
