import { useState } from 'react';
import type { ScheduleTriggerHealthResponse } from '@pertexo/contracts';
import { ConfirmDialog } from '@/components/patterns/actions/confirm-dialog';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { useNotifications } from '@/components/ui/use-notifications';
import type { ApiClient } from '@/lib/api/client';
import { useScheduleCommand } from '../../../data/mutations/use-trigger-commands';
import { ScheduleCard } from './card';
import { ScheduleNextRuns } from './next-runs';
import { ScheduleOccurrences } from './occurrences';

/**
 * Schedule rows with their next and recent runs. Turning one on is
 * immediate; turning one off asks first, because nothing runs from it until
 * someone turns it back on.
 */
export function SchedulesSection({
  apiClient,
  userId,
  workspaceId,
  workflowId,
  editable,
  triggers,
  stepNameFor,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  workflowId: string;
  editable: boolean;
  triggers: readonly ScheduleTriggerHealthResponse[];
  stepNameFor: (trigger: ScheduleTriggerHealthResponse) => string;
}>) {
  const notifications = useNotifications();
  const schedule = useScheduleCommand({
    apiClient,
    userId,
    workspaceId,
    workflowId,
  });
  const [pausing, setPausing] = useState<ScheduleTriggerHealthResponse>();

  async function setEnabled({
    trigger,
    enabled,
  }: Readonly<{ trigger: ScheduleTriggerHealthResponse; enabled: boolean }>) {
    const done = await schedule.setEnabled({
      triggerId: trigger.id,
      enabled,
    });
    setPausing(undefined);
    if (done)
      notifications.success({
        title: enabled ? 'Schedule turned on' : 'Schedule turned off',
        description: stepNameFor(trigger),
      });
  }

  return (
    <>
      {schedule.error === undefined ? null : (
        <li>
          <Notice tone="destructive">{schedule.error}</Notice>
        </li>
      )}
      {triggers.map((trigger) => (
        <ScheduleOccurrences
          key={trigger.id}
          apiClient={apiClient}
          userId={userId}
          workspaceId={workspaceId}
          workflowId={workflowId}
          triggerId={trigger.id}
        >
          {(latest, history) => (
            <ScheduleCard
              trigger={trigger}
              stepName={stepNameFor(trigger)}
              editable={editable}
              pending={schedule.pendingTriggerId === trigger.id}
              disabled={schedule.pendingTriggerId !== undefined}
              onEnabledChange={(enabled) => {
                if (enabled) void setEnabled({ trigger, enabled: true });
                else setPausing(trigger);
              }}
              nextRuns={
                trigger.recurrence === null ? undefined : (
                  <ScheduleNextRuns
                    apiClient={apiClient}
                    userId={userId}
                    workspaceId={workspaceId}
                    workflowId={workflowId}
                    trigger={trigger}
                  />
                )
              }
              latestOccurrence={latest}
              history={history}
            />
          )}
        </ScheduleOccurrences>
      ))}
      <ConfirmDialog
        state={{
          open: pausing !== undefined,
          onOpenChange: (open) => {
            if (!open) setPausing(undefined);
          },
          locked: schedule.pendingTriggerId !== undefined,
        }}
        title="Turn off this schedule?"
        description="No new runs start from it until you turn it back on. Runs already in progress finish normally."
        onSubmit={() =>
          pausing === undefined
            ? undefined
            : setEnabled({ trigger: pausing, enabled: false })
        }
        submitDisabled={schedule.pendingTriggerId !== undefined}
        actions={{
          cancel: {
            kind: 'close',
            label: 'Keep it on',
            variant: 'ghost',
            disabled: schedule.pendingTriggerId !== undefined,
          },
          confirm: {
            label: 'Turn off',
            type: 'submit',
            variant: 'destructive',
            pending: schedule.pendingTriggerId !== undefined,
            pendingLabel: 'Turning off…',
          },
        }}
      ></ConfirmDialog>
    </>
  );
}
