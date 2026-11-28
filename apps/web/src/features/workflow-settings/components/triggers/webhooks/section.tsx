import { WebhookAuthenticationDialog } from './authentication-dialog';
import { useState } from 'react';
import type { WebhookTriggerHealthResponse } from '@pertexo/contracts';
import { ConfirmDialog } from '@/components/patterns/actions/confirm-dialog';
import { useNotifications } from '@/components/ui/use-notifications';
import type { ApiClient } from '@/lib/api/client';
import {
  useWebhookCommand,
  type WebhookCommand,
} from '../../../data/mutations/use-trigger-commands';
import type { WebhookCommandIntent } from '../../../data/workflow-settings.api';
import { RotateSecretDialog } from './rotate-secret-dialog';
import { SecretRevealDialog } from './secret-reveal-dialog';
import { WebhookCard } from './card';
import { WebhookDeliveries } from './deliveries';

const DONE: Readonly<Record<WebhookCommand, string>> = {
  provision: 'Endpoint created',
  authentication: 'Authentication updated',
  'rotate-endpoint': 'Address regenerated',
  'rotate-secret': 'Webhook secret rotated',
};

/**
 * Webhook cards and their commands. Only one command runs at a time, new
 * credentials must be acknowledged before the next, and an unconfirmed
 * command must be retried exactly before anything else is sent.
 */
type WebhooksSectionProps = Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  workflowId: string;
  editable: boolean;
  triggers: readonly WebhookTriggerHealthResponse[];
  stepNameFor: (trigger: WebhookTriggerHealthResponse) => string;
}>;

export function WebhooksSection(props: WebhooksSectionProps) {
  const model = useWebhookActions(props);
  const configuring = model.configuring;
  return (
    <>
      {model.triggers.map((trigger) => (
        <WebhookCard
          key={trigger.id}
          trigger={trigger}
          stepName={model.stepNameFor(trigger)}
          editable={model.editable}
          blocked={model.webhook.blocked}
          deliveries={
            <WebhookDeliveries
              apiClient={model.apiClient}
              userId={model.userId}
              workspaceId={model.workspaceId}
              workflowId={model.workflowId}
              triggerId={trigger.id}
              endpointReady={trigger.endpointReady}
            />
          }
          command={{
            pendingCommand:
              model.webhook.pending?.triggerId === trigger.id
                ? model.webhook.pending.command
                : undefined,
            unresolved:
              model.webhook.unresolvedAttempt?.triggerId === trigger.id
                ? model.webhook.unresolvedAttempt
                : undefined,
            onCommand: (command) => {
              if (command === 'authentication') model.setConfiguring(trigger);
              else if (command === 'provision')
                void model.run(trigger.id, { command });
              else if (command === 'rotate-secret')
                model.setConfirming({ triggerId: trigger.id, command });
              else if (trigger.addressRevision !== undefined)
                model.setConfirming({
                  triggerId: trigger.id,
                  command,
                  expectedRevision: trigger.addressRevision,
                });
            },
            onRetryUnresolved: () => void model.retry(),
            failure:
              model.webhook.error?.triggerId === trigger.id
                ? model.webhook.error.message
                : undefined,
          }}
        />
      ))}
      {configuring === undefined ? null : (
        <WebhookAuthenticationDialog
          key={configuring.id}
          authentication={configuring.authentication}
          pending={model.webhook.pending?.command === 'authentication'}
          blocked={model.webhook.blocked}
          error={
            model.webhook.error?.triggerId === configuring.id
              ? model.webhook.error.message
              : undefined
          }
          onSave={(authentication) =>
            model.run(configuring.id, {
              command: 'authentication',
              authentication,
            })
          }
          onClose={() => {
            model.setConfiguring(undefined);
          }}
        />
      )}
      <ConfirmDialog
        state={{
          open: model.confirming?.command === 'rotate-endpoint',
          onOpenChange: (open) => {
            if (!open) model.setConfirming(undefined);
          },
          locked: model.webhook.pending?.command === 'rotate-endpoint',
        }}
        title="Regenerate webhook address?"
        description="The old address stops working immediately. Update every caller with the new address."
        onSubmit={() =>
          model.confirming?.command !== 'rotate-endpoint'
            ? undefined
            : model.run(model.confirming.triggerId, {
                command: 'rotate-endpoint',
                expectedRevision: model.confirming.expectedRevision,
              })
        }
        submitDisabled={model.webhook.pending?.command === 'rotate-endpoint'}
        actions={{
          cancel: {
            kind: 'close',
            label: 'Cancel',
            className: 'min-h-11',
            variant: 'ghost',
            disabled: model.webhook.pending?.command === 'rotate-endpoint',
          },
          confirm: {
            label: 'Regenerate address',
            className: 'min-h-11',
            type: 'submit',
            variant: 'destructive',
            pending: model.webhook.pending?.command === 'rotate-endpoint',
            pendingLabel: 'Regenerating…',
          },
        }}
      ></ConfirmDialog>
      <RotateSecretDialog
        open={model.confirming?.command === 'rotate-secret'}
        headerSecret={
          model.triggers.find(
            (trigger) => trigger.id === model.confirming?.triggerId,
          )?.authentication.mode === 'header_secret'
        }
        pending={model.webhook.pending?.command === 'rotate-secret'}
        onRotate={(endpointKey) =>
          model.confirming === undefined
            ? Promise.resolve()
            : model.run(model.confirming.triggerId, {
                command: 'rotate-secret',
                endpointKey: endpointKey.trim(),
              })
        }
        onClose={() => {
          model.setConfirming(undefined);
        }}
      />
      <SecretRevealDialog
        credentials={model.webhook.credentials?.response}
        onDone={() => {
          const command = model.webhook.credentials?.command;
          model.webhook.acknowledgeCredentials();
          if (command !== undefined)
            model.notifications.success({ title: DONE[command] });
        }}
      />
    </>
  );
}

function useWebhookActions({
  apiClient,
  userId,
  workspaceId,
  workflowId,
  editable,
  triggers,
  stepNameFor,
}: WebhooksSectionProps) {
  const notifications = useNotifications();
  const webhook = useWebhookCommand({
    apiClient,
    userId,
    workspaceId,
    workflowId,
  });
  const [confirming, setConfirming] = useState<
    | Readonly<{
        triggerId: string;
        command: 'rotate-secret';
      }>
    | Readonly<{
        triggerId: string;
        command: 'rotate-endpoint';
        expectedRevision: string;
      }>
  >();

  const [configuring, setConfiguring] =
    useState<WebhookTriggerHealthResponse>();

  async function run(triggerId: string, body: WebhookCommandIntent) {
    const outcome = await webhook.execute(triggerId, body);
    setConfirming(undefined);
    if (outcome !== 'failed' && outcome !== 'blocked')
      setConfiguring(undefined);
    if (outcome === 'updated')
      notifications.success({ title: DONE[body.command] });
    if (outcome === 'complete')
      notifications.info({
        title: 'That change was already made',
        description:
          'Its credentials were shown the first time. Rotate again if they weren’t stored.',
      });
  }

  async function retry() {
    const outcome = await webhook.retryUncertain();
    if (outcome === 'complete')
      notifications.success({ title: 'Confirmed — the change went through' });
  }

  return {
    triggers,
    stepNameFor,
    editable,
    webhook,
    setConfiguring,
    run,
    setConfirming,
    retry,
    apiClient,
    userId,
    workspaceId,
    workflowId,
    configuring,
    confirming,
    notifications,
  } as const;
}
