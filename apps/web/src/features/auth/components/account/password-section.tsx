import type { AccountSecurityResponse } from '@pertexo/contracts';
import { useState, type SyntheticEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetBody,
  SheetClose,
  SheetFooter,
  SheetHeader,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useFieldValues } from '@/components/ui/use-field-validation';
import { useNotifications } from '@/components/ui/use-notifications';
import { isApiError } from '@/lib/api/error';
import type { ApiClient } from '@/lib/api/client';
import { useAccountPasswordSave } from '../../data/account-security/account-security.mutations';
import {
  confirmationProblem,
  DEFAULT_MINIMUM_PASSWORD_LENGTH,
  newPasswordProblem,
  currentPasswordProblem,
} from '../../forms/field-rules';
import { PasswordField } from '../../forms/password-field';
import { ProgressButton } from '@/components/ui/progress-button';
import { AccountCommandFailure } from './section';
import { SettingRow } from '@/components/patterns/settings/row';

// The account endpoints accept new passwords of at least 12 characters.
const MINIMUM_LENGTH = DEFAULT_MINIMUM_PASSWORD_LENGTH;

/**
 * Change the password, or set one up for an account that only signs in with
 * a provider. Passwords stay in the form, never in a query or mutation cache.
 */
export function AccountPasswordSection({
  apiClient,
  userId,
  security,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  security: AccountSecurityResponse;
}>) {
  const [open, setOpen] = useState(false);
  const hasPassword = security.methods.some(
    (method) => method.kind === 'password',
  );
  const fields = useFieldValues(
    {
      current: (value) =>
        hasPassword ? currentPasswordProblem(value) : undefined,
      password: (value) => newPasswordProblem(value, MINIMUM_LENGTH),
      confirmation: (value, values) =>
        confirmationProblem(value, values.password),
    },
    { current: '', password: '', confirmation: '' },
  );
  const save = useAccountPasswordSave(apiClient, userId);
  const notifications = useNotifications();
  const { pending, failure } = save;

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = fields.validate();
    if (values === undefined) return;
    const { current, password } = values;
    const outcome = await save.run({ hasPassword, current, password });
    if (outcome.kind !== 'done') return;
    fields.reset();
    notifications.success({
      title: hasPassword ? 'Password changed' : 'Password added',
      description: 'Your other devices were signed out.',
    });
  }

  const title = hasPassword ? 'Change password' : 'Add password';
  const description = hasPassword
    ? 'Changing it signs you out on your other devices.'
    : 'Sign in with an email and password as well as your provider.';

  return (
    <SettingRow
      title="Password"
      description={description}
      action={
        <Sheet
          open={open}
          disablePointerDismissal={pending}
          onOpenChange={(next) => {
            if (pending) return;
            if (!next) fields.reset();
            setOpen(next);
          }}
        >
          <SheetTrigger render={<Button variant="outline" />}>
            {title}
          </SheetTrigger>
          <SheetContent closeDisabled={pending}>
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>{description}</SheetDescription>
            </SheetHeader>
            <form
              noValidate
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={(event) => void submit(event)}
            >
              <SheetBody className="flex flex-col gap-4">
                {hasPassword ? (
                  <PasswordField
                    id="account-current-password"
                    label="Current password"
                    autoComplete="current-password"
                    disabled={pending}
                    {...fields.field('current')}
                    {...fields.control('current')}
                  />
                ) : null}
                <PasswordField
                  id="account-new-password"
                  label="New password"
                  autoComplete="new-password"
                  minimumLength={MINIMUM_LENGTH}
                  disabled={pending}
                  {...fields.field('password')}
                  {...fields.control('password')}
                />
                <PasswordField
                  id="account-confirm-password"
                  label="Confirm new password"
                  autoComplete="new-password"
                  disabled={pending}
                  {...fields.field('confirmation')}
                  {...fields.control('confirmation')}
                />
                {failure === undefined ? null : (
                  <AccountCommandFailure
                    error={failure}
                    action={
                      hasPassword
                        ? 'changing your password'
                        : 'adding a password'
                    }
                    message={
                      hasPassword &&
                      isApiError(failure) &&
                      failure.status === 400
                        ? 'Your current password wasn’t accepted. Check it and try again.'
                        : undefined
                    }
                  />
                )}
              </SheetBody>
              <SheetFooter>
                <SheetClose
                  render={
                    <Button type="button" variant="ghost" disabled={pending} />
                  }
                >
                  Cancel
                </SheetClose>
                <ProgressButton
                  type="submit"
                  variant="primary"
                  pending={pending}
                  pendingLabel="Saving…"
                >
                  {title}
                </ProgressButton>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>
      }
    />
  );
}
