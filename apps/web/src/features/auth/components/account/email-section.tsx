import type { AccountSecurityResponse } from '@pertexo/contracts';
import type { SyntheticEvent } from 'react';
import { LabelledField } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFieldValues } from '@/components/ui/use-field-validation';
import type { ApiClient } from '@/lib/api/client';
import { useRequestAccountEmailChange } from '../../data/account-security/account-security.mutations';
import { newEmailProblem } from '../../forms/field-rules';
import { ProgressButton } from '@/components/ui/progress-button';
import { AccountCommandFailure } from './section';
import {
  SheetBody,
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Notice } from '@/components/patterns/notices/inline-notice';

/** Change email: confirmed at the old address, then verified at the new. */
export function AccountEmailSection({
  apiClient,
  security,
}: Readonly<{ apiClient: ApiClient; security: AccountSecurityResponse }>) {
  const mutation = useRequestAccountEmailChange(apiClient);
  const fields = useFieldValues(
    {
      email: (value) =>
        newEmailProblem(value) ??
        (value.trim().toLowerCase() === security.email.toLowerCase()
          ? 'That’s your current email. Enter a different one.'
          : undefined),
    },
    { email: '' },
  );

  function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    const values = fields.validate();
    if (values === undefined) return;
    mutation.reset();
    mutation.mutate(values.email.trim());
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>Change email</SheetTitle>
        <SheetDescription>
          We confirm it at your current address, then at the new one. Finishing
          signs you out everywhere.
        </SheetDescription>
      </SheetHeader>
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={submit}
      >
        <SheetBody className="flex flex-col gap-4">
          <LabelledField
            id="account-new-email"
            label="New email"
            {...fields.field('email')}
          >
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="email"
                disabled={mutation.isPending}
                {...fields.control('email')}
                onChange={(event) => {
                  mutation.reset();
                  fields.setValue('email', event.target.value);
                }}
              />
            )}
          </LabelledField>
          {mutation.error === null ? null : (
            <AccountCommandFailure
              error={mutation.error}
              action="changing your email"
            />
          )}
          {mutation.isSuccess ? (
            <Notice tone="info" glyph="waiting">
              Check your current inbox to confirm the change. Then verify the
              new address.
            </Notice>
          ) : null}
        </SheetBody>
        <SheetFooter>
          <SheetClose
            render={
              <Button
                type="button"
                variant="ghost"
                disabled={mutation.isPending}
              />
            }
          >
            {mutation.isSuccess ? 'Close' : 'Cancel'}
          </SheetClose>
          <ProgressButton
            type="submit"
            variant="primary"
            pending={mutation.isPending}
            pendingLabel="Sending…"
          >
            Change email
          </ProgressButton>
        </SheetFooter>
      </form>
    </>
  );
}
