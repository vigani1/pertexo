import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { MessageSquareIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/class-names';
import type { WorkflowHubTab } from './workflow-hub-tabs';

export function HubUtility({
  activeTab,
  workspaceId,
  workflowId,
  presence,
  children,
}: Readonly<{
  activeTab: WorkflowHubTab;
  workspaceId: string;
  workflowId: string;
  presence: ReactNode;
  children: ReactNode;
}>) {
  const build = activeTab === 'build';
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1">
      <div
        className={
          build ? 'max-sm:absolute max-sm:right-2 max-sm:bottom-0.5' : undefined
        }
      >
        {presence}
      </div>
      {/* Comments sit with presence on wide screens and in the phone menu. */}
      <Link
        to="/w/$workspaceId/workflows/$workflowId/comments"
        params={{ workspaceId, workflowId }}
        aria-label="Comments"
        aria-current={activeTab === 'comments' ? 'page' : undefined}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          build ? 'hidden' : 'max-sm:hidden',
        )}
      >
        <MessageSquareIcon aria-hidden="true" />
      </Link>
      {children}
    </div>
  );
}
