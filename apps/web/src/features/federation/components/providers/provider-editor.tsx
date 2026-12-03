import { Disclosure } from '@/components/ui/disclosure';
import { CurrentProviderSettings } from './revision-notice';
import { ReadRecovery } from '@/components/patterns/states/read-recovery';
import type { ReactNode } from 'react';
import type { FederationSettings } from '@pertexo/contracts';
import {
  Sheet,
  SheetContent,
  SheetBody,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import type { FederationScope } from '../../data/federation-settings.api';
import type { useFederationCommand } from '../../data/federation-command.mutations';
import { CommandFeedback } from '../command-feedback';

export type ProviderEditorProps = Readonly<{
  scope: FederationScope;
  organization: NonNullable<FederationSettings['organization']>;
  unavailable?: boolean;
  onClose: () => void;
}>;
export function ProviderDialog({
  title,
  description,
  locked,
  unavailable,
  onClose,
  children,
  save,
}: Readonly<{
  title: string;
  description: string;
  locked: boolean;
  unavailable: boolean;
  onClose: () => void;
  children: ReactNode;
  save: Readonly<{
    command: ReturnType<typeof useFederationCommand>;
    disabled: boolean;
    formId: string;
  }>;
}>) {
  return (
    <Sheet
      open
      disablePointerDismissal={locked}
      onOpenChange={(open) => {
        if (!open && !locked) onClose();
      }}
    >
      <SheetContent closeLabel="Dismiss drawer" closeDisabled={locked}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-4">
          {unavailable ? (
            <Notice tone="warning">
              This provider was removed in another tab. Your inputs are kept,
              but it cannot be saved. Close the form to discard these edits.
            </Notice>
          ) : null}
          {children}
        </SheetBody>
        <ProviderFooter {...save} onClose={onClose} />
      </SheetContent>
    </Sheet>
  );
}
export function ProviderSaveFeedback({
  command,
}: Readonly<{
  command: ReturnType<typeof useFederationCommand>;
}>) {
  return (
    <>
      <CommandFeedback command={command} />
      {command.expired ? (
        <div className="space-y-3">
          <Button
            type="button"
            variant="outline"
            disabled={command.pending}
            onClick={() => {
              void command.refreshCurrent();
            }}
          >
            Check current settings
          </Button>
          {command.revisionRead?.kind === 'read-failed' ? (
            <ReadRecovery
              error={command.revisionRead.error}
              resource="current provider settings"
              retrying={command.pending}
              retry={() => {
                void command.refreshCurrent();
              }}
            />
          ) : null}
          {command.revisionRead?.kind === 'refreshed' ? (
            <Disclosure summary="Current provider settings" defaultOpen>
              {command.revisionRead.value.organization?.providers.map(
                (provider) => (
                  <CurrentProviderSettings
                    key={provider.id}
                    provider={provider}
                  />
                ),
              )}
            </Disclosure>
          ) : null}
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Changing a required provider needs another tested provider first, or
        required SSO turned off. Provider changes end its existing sessions.
      </p>
    </>
  );
}

function ProviderFooter({
  command,
  disabled,
  formId,
  onClose,
}: Readonly<{
  command: ReturnType<typeof useFederationCommand>;
  disabled: boolean;
  formId: string;
  onClose: () => void;
}>) {
  const locked = command.pending || command.uncertain;
  return (
    <SheetFooter>
      <Button
        type="button"
        variant="ghost"
        onClick={onClose}
        disabled={command.pending || (command.uncertain && !command.expired)}
      >
        {command.expired ? 'Discard and close' : 'Cancel'}
      </Button>
      <ProgressButton
        type="submit"
        form={formId}
        variant="primary"
        pending={command.pending}
        pendingLabel="Saving…"
        disabled={locked || disabled}
      >
        Save provider
      </ProgressButton>
    </SheetFooter>
  );
}
