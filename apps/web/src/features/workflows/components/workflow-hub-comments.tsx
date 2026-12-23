import { Link } from '@tanstack/react-router';
import { MessageSquareIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';

/** The workflow's discussion; a phone and Build open it from the ⋯ menu. */
export function HubComments({
  current,
  workspaceId,
  workflowId,
}: Readonly<{
  current: boolean;
  workspaceId: string;
  workflowId: string;
}>) {
  return (
    <Link
      to="/w/$workspaceId/workflows/$workflowId/comments"
      params={{ workspaceId, workflowId }}
      aria-label="Comments"
      aria-current={current ? 'page' : undefined}
      className={buttonVariants({
        variant: 'ghost',
        size: 'icon-sm',
        className: 'max-sm:hidden',
      })}
    >
      <MessageSquareIcon aria-hidden="true" />
    </Link>
  );
}
