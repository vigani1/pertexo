import { ReceiptFooter } from '@/components/patterns/actions/receipt-footer';
import type { IssuedWebhookCredentials } from '../../../data/mutations/use-trigger-commands';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { webhookAddress } from '../../../model/triggers/endpoint-key';
import { CopyField } from '../../copy-field';

function RevealContent({
  credentials,
  onDone,
}: Readonly<{
  credentials: IssuedWebhookCredentials;
  onDone: () => void;
}>) {
  const { command, response } = credentials;
  const { endpointKey, signingSecret, trigger } = response;
  return (
    <>
      <SheetHeader>
        <SheetTitle>Store these now</SheetTitle>
        <SheetDescription>
          Pertexo shows them once. Keep them in your secrets manager — you can
          rotate them later, but you can’t see them again.
        </SheetDescription>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-4">
        {endpointKey === undefined ? null : (
          <>
            <CopyField
              label="Webhook address"
              value={webhookAddress(endpointKey)}
            />
            {command === 'rotate-endpoint' ? null : (
              <CopyField label="Endpoint key" value={endpointKey} />
            )}
          </>
        )}
        {signingSecret === undefined ? null : (
          <CopyField
            label={
              trigger.authentication.mode === 'header_secret'
                ? 'Header secret'
                : 'Signing secret'
            }
            value={signingSecret}
          />
        )}
      </SheetBody>
      <ReceiptFooter
        surface="drawer"
        acknowledgment="I’ve stored these"
        onDone={onDone}
      />
    </>
  );
}

/**
 * Newly issued webhook credentials, shown once. It can't be dismissed until
 * the person confirms they've stored them.
 */
export function SecretRevealDialog({
  credentials,
  onDone,
}: Readonly<{
  credentials: IssuedWebhookCredentials | undefined;
  onDone: () => void;
}>) {
  return (
    <Sheet open={credentials !== undefined} disablePointerDismissal>
      <SheetContent closeLabel="Dismiss drawer">
        {credentials === undefined ? null : (
          <RevealContent credentials={credentials} onDone={onDone} />
        )}
      </SheetContent>
    </Sheet>
  );
}
