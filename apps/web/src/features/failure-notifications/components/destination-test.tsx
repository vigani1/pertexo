import { RETRY_WINDOW_ENDED } from '@/lib/api/commands/command-retry';
import {
  SheetFooter,
  Sheet,
  SheetContent,
  SheetBody,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { useState } from 'react';
import type { FailureNotificationDestinationResponse } from '@pertexo/contracts';
import { TestThread } from '@/features/connections/connections-views.public';
import type { TestPhase } from '@/features/connections/public';
import { Button } from '@/components/ui/button';
import { StatusMark } from '@/components/patterns/status/status-mark';
import type { DestinationMutationScope } from '../data/failure-notifications.mutations';
import { useDestinationTest } from '../data/destination-test.mutations';

export function DestinationTest({
  scope,
  destination,
  label,
  disabled,
}: Readonly<{
  scope: DestinationMutationScope;
  destination: FailureNotificationDestinationResponse;
  label: string;
  disabled: boolean;
}>) {
  const [confirming, setConfirming] = useState(false);
  const test = useDestinationTest(scope, destination);
  const uncertain = test.phase === 'unsure';
  const pending = test.phase === 'running';
  let idleSendLabel = uncertain ? 'Check result' : 'Send test';
  let accessibleLabel = uncertain
    ? `Check test result for ${label}`
    : `Send test to ${label}`;
  if (test.expired) {
    idleSendLabel = 'Start a new attempt';
    accessibleLabel = `Start a new attempt for ${label}`;
  }
  const send = () => {
    setConfirming(false);
    if (test.expired) test.startNewAttempt();
    else test.run();
  };
  return (
    <div className="col-span-full w-full max-w-sm min-w-0 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Send a test alert to check this destination
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={
            disabled || pending || test.permissionLost || test.waitSeconds > 0
          }
          aria-label={accessibleLabel}
          onClick={() => {
            if (uncertain && !test.expired) send();
            else setConfirming(true);
          }}
        >
          {pending ? 'Sending…' : idleSendLabel}
        </Button>
      </div>
      {test.conflict ? (
        <Button type="button" variant="outline" onClick={test.reload}>
          Reload destination
        </Button>
      ) : null}
      {test.waitSeconds > 0 ? (
        <p role="status">Try again in {test.waitSeconds} s.</p>
      ) : null}
      <TestThread
        provider={
          destination.kind === 'system_mail' ? 'email' : destination.kind
        }
        phase={test.phase}
        className="mt-3 h-20"
      />
      <div
        aria-live="polite"
        aria-atomic="true"
        className="mt-2 text-xs text-muted-foreground"
      >
        {test.expired ? (
          <p>
            {RETRY_WINDOW_ENDED} Check the destination before sending another
            test.
          </p>
        ) : (
          <DestinationTestResult
            phase={test.phase}
            label={label}
            failure={test.failure}
          />
        )}
      </div>
      <Sheet open={confirming} onOpenChange={setConfirming}>
        <SheetContent closeLabel="Dismiss drawer">
          <SheetHeader>
            <SheetTitle>Send a test alert</SheetTitle>
          </SheetHeader>
          <SheetBody>
            <SheetDescription>
              Send one real test message to {label}? It will say that no
              workflow failed.
            </SheetDescription>
          </SheetBody>
          <SheetFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setConfirming(false);
              }}
            >
              Cancel
            </Button>
            <Button type="button" variant="primary" onClick={send}>
              Send test
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function DestinationTestResult({
  phase,
  label,
  failure,
}: Readonly<{
  phase: TestPhase;
  label: string;
  failure: string | undefined;
}>) {
  switch (phase) {
    case 'running':
      return <StatusMark tone="live">Sending one test message…</StatusMark>;
    case 'ok':
      return (
        <StatusMark tone="success">
          The service accepted the test message.
        </StatusMark>
      );
    case 'unsure':
      return (
        <p>
          Delivery wasn’t confirmed. Check the destination before another test.
          Check result repeats this attempt without sending again.
        </p>
      );
    case 'failed':
      return (
        <p>
          {failure ??
            'The test couldn’t be sent. Review the destination and its connection before trying again.'}
        </p>
      );
    case 'idle':
      return <p>A test sends one real message to {label}.</p>;
  }
}
