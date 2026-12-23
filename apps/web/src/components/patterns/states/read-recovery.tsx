import { SignInAction } from './sign-in-action';
import type { ReactNode } from 'react';
import { isApiError, isSessionExpired } from '@/lib/api/error';
import { describeReadError, supportReference } from '@/lib/api/error-copy';
import { useReadRetry } from '@/lib/hooks/use-read-retry';
import { ProgressButton } from '@/components/ui/progress-button';
import { CopyButton } from '@/components/ui/copy-button';

const recoveryLooks = {
  default: {
    frame: 'flex min-w-0 flex-wrap items-center gap-2',
    message: 'min-w-0',
    action: { variant: 'outline', size: 'sm' },
  },
  centred: {
    frame: 'flex min-w-0 flex-col items-center gap-3',
    message: 'min-w-0 text-sm text-muted-foreground',
    action: { variant: 'outline' },
  },
  compact: {
    frame: 'flex min-w-0 items-center gap-1',
    message: 'min-w-0 leading-tight',
    action: { variant: 'ghost', size: 'xs', className: 'w-28 shrink-0' },
  },
} as const;

export function ReadRecovery({
  error,
  resource,
  retrying,
  retry,
  message,
  note,
  label = 'Retry',
  pendingLabel = 'Trying again…',
  disabled = false,
  appearance = 'default',
}: Readonly<{
  error: unknown;
  resource: string;
  retrying: boolean;
  retry: () => void;
  message?: ReactNode;
  /**
   * A sentence that stays true whatever the cause, such as what is already
   * shown being unchanged. It follows the final cause, including the session
   * and rate-limit wording that replaces `message`.
   */
  note?: string;
  label?: string;
  pendingLabel?: string;
  disabled?: boolean;
  appearance?: keyof typeof recoveryLooks;
}>) {
  const waitSeconds = useReadRetry(error);
  const reference =
    appearance === 'compact' ? undefined : supportReference(error);
  const look = recoveryLooks[appearance];
  const expired = isSessionExpired(error);
  const inaccessible =
    isApiError(error) && [403, 404].includes(error.status ?? 0);
  let description =
    message === undefined ? describeReadError(error, resource) : message;
  if (expired) description = describeReadError(error, resource);
  if (isApiError(error) && error.status === 429)
    description =
      waitSeconds > 0
        ? `Too many requests. Try again in ${String(waitSeconds)} s.`
        : 'Too many requests. You can try again now.';
  const action = (
    <ProgressButton
      type="button"
      {...look.action}
      pending={retrying}
      pendingLabel={pendingLabel}
      disabled={disabled}
      waitSeconds={waitSeconds}
      onClick={retry}
    >
      {label}
    </ProgressButton>
  );
  return (
    <div className={look.frame}>
      <span className={look.message}>
        {description}
        {note === undefined ? null : ` ${note}`}
      </span>
      {action}
      {expired ? <SignInAction /> : null}
      {inaccessible ? (
        <a className="underline" href="/">
          Go to Home
        </a>
      ) : null}
      {reference === undefined ? null : (
        <CopyButton
          value={reference}
          label="Copy error ID"
          display={reference}
          className="max-w-full break-all"
        />
      )}
    </div>
  );
}
