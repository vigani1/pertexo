import { Link } from '@tanstack/react-router';
import type { ApiClient } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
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
    <main
      id="main"
      tabIndex={-1}
      className="min-h-dvh bg-background px-5 py-12 text-foreground"
    >
      <div className="mx-auto flex max-w-xl flex-col gap-6">
        <p className="font-heading text-lg">Pertexo</p>
        <h1 aria-live="polite" className="font-heading text-2xl">
          {heading}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
        {command.isError ? (
          <Notice tone="warning">
            This link is unavailable or could not be confirmed. You can retry,
            or sign in and change Notification settings.
          </Notice>
        ) : null}
        {canConfirm ? (
          <Button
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
        <Link to="/login" className="text-sm underline underline-offset-4">
          Sign in
        </Link>
      </div>
    </main>
  );
}

function unsubscribeMessage(token: string | null, completed: boolean) {
  if (token === null)
    return {
      heading: 'Unsubscribe link unavailable',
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
