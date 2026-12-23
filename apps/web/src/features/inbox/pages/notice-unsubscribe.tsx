import { Link } from '@tanstack/react-router';
import type { ApiClient } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import { CoreOrb } from '@/components/patterns/core/orb';
import { FullScreen } from '@/components/patterns/states/full-screen';
import {
  SystemState,
  SystemStateActions,
  SystemStateArt,
  SystemStateDescription,
  SystemStateTitle,
} from '@/components/patterns/states/system';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { useNoticeUnsubscribe } from '../data/notice-unsubscribe.mutations';
/** No query key or automatic request contains the fragment capability. */
export function NoticeUnsubscribePage({
  apiClient,
  token,
}: {
  apiClient: ApiClient;
  token: string | null;
}) {
  const command = useNoticeUnsubscribe(apiClient, token);
  const canConfirm = token !== null && !command.isSuccess;
  const { heading, description } = unsubscribeMessage(token, command.isSuccess);
  return (
    <FullScreen>
      <SystemState>
        <SystemStateArt>
          <CoreOrb state="idle" className="size-44" />
        </SystemStateArt>
        <SystemStateTitle aria-live="polite">{heading}</SystemStateTitle>
        <SystemStateDescription>{description}</SystemStateDescription>
        {command.isError ? (
          <Notice tone="warning">
            This link is unavailable or could not be confirmed. You can retry,
            or sign in and change Notification settings.
          </Notice>
        ) : null}
        <SystemStateActions>
          <Link
            to="/login"
            className={buttonVariants({
              variant: canConfirm ? 'ghost' : 'primary',
            })}
          >
            Sign in
          </Link>
          {canConfirm ? (
            <Button
              variant="primary"
              disabled={command.isPending}
              onClick={() => {
                command.mutate();
              }}
            >
              {command.isPending
                ? 'Turning email off…'
                : 'Turn off personal email'}
            </Button>
          ) : null}
        </SystemStateActions>
      </SystemState>
    </FullScreen>
  );
}

function unsubscribeMessage(token: string | null, completed: boolean) {
  if (token === null)
    return {
      heading: 'This unsubscribe link doesn’t work',
      description: 'Sign in to change your notification email settings.',
    };
  if (completed)
    return {
      heading: 'Personal notification email is off',
      description: 'You can turn it back on in Notification settings.',
    };
  return {
    heading: 'Turn off personal email?',
    description:
      'This turns off workspace notification email for your account. Your Inbox, pending requests and shared workflow alerts stay available.',
  };
}
