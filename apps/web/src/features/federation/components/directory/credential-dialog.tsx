import { RESOURCE_NAME_MAX_LENGTH } from '@pertexo/workflow-model';
import { formatCount } from '@/lib/format/count';
import { ReceiptFooter } from '@/components/patterns/actions/receipt-footer';
import { useId, useRef, useState } from 'react';
import { directoryCredentialCreateSchema } from '@pertexo/contracts';
import {
  Sheet,
  SheetContent,
  SheetBody,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ProgressButton } from '@/components/ui/progress-button';
import { CopyButton } from '@/components/ui/copy-button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { isUnconfirmedCommand } from '@/lib/api/commands/command-retry';
import { describeCommandError } from '@/lib/api/error-copy';
import { useDirectoryCredentialIssue } from '../../data/directory.mutations';
import type { FederationScope } from '../../data/federation-settings.api';

type View =
  | Readonly<{ kind: 'form'; error?: string }>
  | Readonly<{ kind: 'unconfirmed' }>
  | Readonly<{ kind: 'secret'; secret: string }>;
/** A bearer secret stays in this mounted dialog; it never enters a Query cache. */
export function DirectoryCredentialDialog({
  scope,
  revision,
  onRefresh,
  onClose,
}: Readonly<{
  scope: FederationScope;
  revision: number;
  onRefresh: () => void;
  onClose: () => void;
}>) {
  const id = useId(),
    request = useDirectoryCredentialIssue(scope),
    nameInput = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<View>({ kind: 'form' }),
    [name, setName] = useState('');
  async function create() {
    if (view.kind !== 'form') return;
    const input = directoryCredentialCreateSchema.safeParse({
      name,
      expectedRevision: revision,
    });
    if (!input.success) {
      setView({
        kind: 'form',
        error: `Enter a credential name, up to ${formatCount(RESOURCE_NAME_MAX_LENGTH, 'character')}.`,
      });
      nameInput.current?.focus();
      return;
    }
    setView({ kind: 'form' });
    const outcome = await request.run(input.data);
    if (outcome.kind === 'superseded') return;
    if (outcome.kind === 'done') {
      setView(
        outcome.value.replayed
          ? { kind: 'unconfirmed' }
          : { kind: 'secret', secret: outcome.value.secret },
      );
      onRefresh();
    } else if (isUnconfirmedCommand(outcome.cause)) {
      setView({ kind: 'unconfirmed' });
      onRefresh();
    } else
      setView({
        kind: 'form',
        error: describeCommandError(
          outcome.cause,
          'creating this provisioning credential',
        ),
      });
  }
  return (
    <Sheet
      open
      disablePointerDismissal={request.pending || view.kind === 'secret'}
      onOpenChange={(open) => {
        if (!open && !request.pending && view.kind !== 'secret') onClose();
      }}
    >
      <SheetContent
        closeLabel="Dismiss drawer"
        closeDisabled={request.pending || view.kind === 'secret'}
      >
        <SheetHeader>
          <SheetTitle>{credentialTitle[view.kind]}</SheetTitle>
          <SheetDescription>
            {view.kind === 'form'
              ? 'This credential can provision users and groups across the linked workspaces. Keep it in your identity provider’s secret settings.'
              : 'Pertexo shows the bearer secret once. It cannot be retrieved later.'}
          </SheetDescription>
        </SheetHeader>
        {view.kind === 'secret' ? (
          <DirectoryCredentialReceipt
            id={id}
            secret={view.secret}
            onClose={onClose}
          />
        ) : null}
        {view.kind === 'unconfirmed' ? (
          <UnconfirmedCredentialNotice
            onRefresh={onRefresh}
            onClose={onClose}
          />
        ) : null}
        {view.kind === 'form' ? (
          <form
            noValidate
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              void create();
            }}
          >
            <SheetBody>
              <LabelledField
                id={`${id}-name`}
                label="Credential name"
                error={view.error}
              >
                {(control) => (
                  <Input
                    {...control}
                    ref={nameInput}
                    value={name}
                    maxLength={128}
                    autoComplete="off"
                    disabled={request.pending}
                    onChange={(event) => {
                      setName(event.target.value);
                      setView({ kind: 'form' });
                    }}
                  />
                )}
              </LabelledField>
            </SheetBody>
            <SheetFooter>
              <Button
                type="button"
                variant="ghost"
                disabled={request.pending}
                onClick={onClose}
              >
                Cancel
              </Button>
              <ProgressButton
                type="submit"
                variant="primary"
                pending={request.pending}
                pendingLabel="Creating credential…"
              >
                Create credential
              </ProgressButton>
            </SheetFooter>
          </form>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const credentialTitle = {
  secret: 'Save this credential now',
  unconfirmed: 'Check your credentials',
  form: 'Create provisioning credential',
} satisfies Record<View['kind'], string>;

function DirectoryCredentialReceipt({
  id,
  secret,
  onClose,
}: Readonly<{ id: string; secret: string; onClose: () => void }>) {
  return (
    <>
      <SheetBody className="flex flex-col gap-5">
        <StatusMark tone="success">Provisioning credential created</StatusMark>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={`${id}-secret`} className="text-sm font-medium">
            Provisioning bearer credential
          </label>
          <CopyButton value={secret} label="Copy provisioning credential" />
        </div>
        <Textarea
          id={`${id}-secret`}
          readOnly
          value={secret}
          autoComplete="off"
          spellCheck={false}
          typography="compact-code"
          className="break-all"
        />
      </SheetBody>
      <ReceiptFooter
        surface="drawer"
        acknowledgment="I’ve saved this credential"
        onDone={onClose}
      />
    </>
  );
}

function UnconfirmedCredentialNotice({
  onRefresh,
  onClose,
}: Readonly<{ onRefresh: () => void; onClose: () => void }>) {
  return (
    <>
      <SheetBody>
        <Notice tone="warning">
          Creation could not be confirmed, or its one-time secret is no longer
          available. Check the list and revoke the credential you cannot use
          before creating a replacement.
        </Notice>
      </SheetBody>
      <SheetFooter>
        <Button
          type="button"
          onClick={() => {
            onRefresh();
            onClose();
          }}
        >
          Close and check credentials
        </Button>
      </SheetFooter>
    </>
  );
}
