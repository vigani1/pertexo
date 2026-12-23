import type { AccessibleWorkspace } from '@pertexo/contracts';
import { Link } from '@tanstack/react-router';
import { whoCan } from '@/features/workspaces/public';

/**
 * No AI connection is chosen yet. Someone who can choose one is sent to the
 * setting; everyone else is told who to ask.
 */
export function AssistantNotConfigured({
  workspace,
}: Readonly<{
  workspace: Pick<AccessibleWorkspace, 'id' | 'capabilities'>;
}>) {
  if (!workspace.capabilities.includes('connection:manage'))
    return (
      <>
        The assistant isn’t set up yet. Workspace {whoCan('connection:manage')}{' '}
        can choose an AI connection and model.
      </>
    );
  return (
    <>
      The assistant isn’t set up yet.{' '}
      <Link
        to="/w/$workspaceId/settings"
        params={{ workspaceId: workspace.id }}
        className="text-foreground underline underline-offset-4"
      >
        Choose an AI connection and model
      </Link>{' '}
      in Settings.
    </>
  );
}
