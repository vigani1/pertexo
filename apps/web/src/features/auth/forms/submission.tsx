import type { ReactNode } from 'react';
import { DialogFooter } from '@/components/ui/dialog';
import { SheetBody, SheetFooter } from '@/components/ui/sheet';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import { cn } from '@/lib/class-names';

/**
 * A sign-in family form inside the lens: its fields, one failure line and the
 * one full-width command, which waits out a rate limit with a countdown.
 */
export function AuthForm({
  failure,
  failureAction,
  className,
  children,
  submission,
  secondaryAction,
  layout = 'lens',
}: Readonly<{
  failure: string | undefined;
  /** One way out of the failure, e.g. a link to reset the password. */
  failureAction?: ReactNode;
  className?: string;
  children: ReactNode;
  secondaryAction?: ReactNode;
  layout?: 'lens' | 'drawer';
  submission: Readonly<{
    pending: boolean;
    pendingLabel: string;
    submitLabel: string;
    waitSeconds?: number;
    onSubmit: () => void;
  }>;
}>) {
  const {
    pending,
    pendingLabel,
    submitLabel,
    waitSeconds = 0,
    onSubmit,
  } = submission;

  const submit = (
    <ProgressButton
      type="submit"
      variant="primary"
      className={
        layout === 'lens' && secondaryAction === undefined
          ? 'mt-1 w-full'
          : undefined
      }
      pending={pending}
      pendingLabel={pendingLabel}
      waitSeconds={waitSeconds}
    >
      {submitLabel}
    </ProgressButton>
  );
  const fields = (
    <>
      {children}
      {failure === undefined ? null : (
        <Notice tone="destructive" action={failureAction}>
          {failure}
        </Notice>
      )}
    </>
  );
  return (
    <form
      noValidate
      className={cn(
        'flex flex-col',
        layout === 'drawer' ? 'min-h-0 flex-1' : 'gap-4',
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {layout === 'drawer' ? (
        <>
          <SheetBody className="flex flex-col gap-4">{fields}</SheetBody>
          <SheetFooter>
            {secondaryAction}
            {submit}
          </SheetFooter>
        </>
      ) : (
        <>
          {fields}
          {secondaryAction === undefined ? (
            submit
          ) : (
            <DialogFooter>
              {secondaryAction}
              {submit}
            </DialogFooter>
          )}
        </>
      )}
    </form>
  );
}
