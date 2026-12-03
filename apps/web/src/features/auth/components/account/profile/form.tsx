import {
  userDisplayNameSchema,
  type UserProfileResponse,
} from '@pertexo/contracts';
import { DISPLAY_NAME_MAX_CHARACTERS } from '@pertexo/workflow-model';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SheetBody, SheetFooter } from '@/components/ui/sheet';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import { useNotifications } from '@/components/ui/use-notifications';
import type { ApiClient } from '@/lib/api/client';
import { formatCount } from '@/lib/format/count';
import { useDisplayNameChange } from '../../../data/display-name.mutations';

// The field takes a little past the limit, so spaces the name is trimmed of
// don't cut a pasted name short.
const TRIMMED_SPACE_CHARACTERS = 32;

/** What is wrong with a name and how to fix it, from the contract's rules. */
function nameProblem(value: string): string | undefined {
  if (userDisplayNameSchema.safeParse(value).success) return undefined;
  const name = value.trim();
  if (name.length === 0) return 'Enter the name teammates should see.';
  if (name.length > DISPLAY_NAME_MAX_CHARACTERS)
    return `Use ${formatCount(DISPLAY_NAME_MAX_CHARACTERS, 'character')} or fewer.`;
  return 'Remove line breaks and tabs from the name.';
}

/**
 * Edits the display name in place. Save sends the revision the edit started
 * from; an unconfirmed save repeats exactly, and a newer name from elsewhere
 * is loaded with the edit kept open.
 */
export function DisplayNameForm({
  apiClient,
  user,
  onClose,
  onChanged,
}: Readonly<{
  apiClient: ApiClient;
  user: UserProfileResponse;
  onClose: () => void;
  onChanged: () => void;
}>) {
  const id = useId();
  const notifications = useNotifications();
  const [name, setName] = useState(user.displayName);
  const baseRevision = useRef(user.revision);
  const validation = useFieldValidation<'name'>();
  const command = useDisplayNameChange({
    apiClient,
    onChanged: (profile) => {
      notifications.success({
        title: `Your name is now ${profile.displayName}`,
      });
      onChanged();
      onClose();
    },
    onReloaded: onChanged,
  });
  const locked = command.pending || command.unconfirmed;

  function submit() {
    if (command.unconfirmed) {
      command.retry();
      return;
    }
    if (!validation.submit({ name: nameProblem(name) })) return;
    const next = name.trim();
    if (next === user.displayName) onClose();
    else {
      // Only the explicit Save after a conflict adopts the displayed revision.
      if (command.conflict) baseRevision.current = user.revision;
      command.save(next, baseRevision.current);
    }
  }

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !locked) onClose();
      }}
    >
      <SheetBody className="flex flex-col gap-3">
        <LabelledField
          id={`${id}-display-name`}
          label="Your name"
          description="Teammates see it in every workspace you belong to."
          error={validation.error('name')}
        >
          {(control) => (
            <Input
              {...control}
              ref={validation.register('name')}
              autoComplete="name"
              autoFocus
              maxLength={DISPLAY_NAME_MAX_CHARACTERS + TRIMMED_SPACE_CHARACTERS}
              value={name}
              disabled={locked}
              onChange={(event) => {
                const next = event.currentTarget.value;
                setName(next);
                validation.change('name', nameProblem(next));
              }}
            />
          )}
        </LabelledField>
        <NameOutcome command={command} latest={user.displayName} />
      </SheetBody>
      <SheetFooter>
        <Button
          type="button"
          variant="ghost"
          disabled={command.pending}
          onClick={() => {
            if (command.unconfirmed) command.dismiss();
            onClose();
          }}
        >
          Cancel
        </Button>
        <ProgressButton
          type="submit"
          variant="primary"
          pending={command.pending}
          pendingLabel="Saving…"
        >
          {command.unconfirmed ? 'Try again' : 'Save'}
        </ProgressButton>
      </SheetFooter>
    </form>
  );
}

function NameOutcome({
  command,
  latest,
}: Readonly<{
  command: ReturnType<typeof useDisplayNameChange>;
  latest: string;
}>) {
  if (command.unconfirmed)
    return (
      <Notice role="alert" tone="warning">
        We couldn’t confirm whether your name changed. Try again — Pertexo
        recognizes the repeat, so it can’t apply twice.
      </Notice>
    );
  if (command.conflict)
    return (
      <Notice role="alert" tone="warning">
        Your name changed somewhere else and is now “{latest}”. Save again to
        replace it.
      </Notice>
    );
  if (command.failure === undefined) return null;
  return (
    <Notice role="alert" tone="destructive">
      {command.failure}
    </Notice>
  );
}
