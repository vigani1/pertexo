import type { AccessibleWorkspace } from '@pertexo/contracts';
import { Link } from '@tanstack/react-router';
import { CheckIcon, ChevronsUpDownIcon, LayoutGridIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/class-names';
import { isWorkspaceOpenable } from '../../model/workspace-availability';
import { WorkspaceMark } from './workspace-mark';

const STATUS_LABEL: Partial<Record<AccessibleWorkspace['status'], string>> = {
  suspended: 'Suspended',
  purging: 'Being deleted',
  pending_deletion: 'Scheduled for deletion',
};

/** Breadcrumb root: the current workspace, switchable in place. */
export function WorkspaceSwitcher({
  workspace,
  workspaces,
  markOnPhone = false,
}: Readonly<{
  workspace: AccessibleWorkspace;
  workspaces: readonly AccessibleWorkspace[];
  /** On a phone show the mark alone, where the breadcrumb needs the room. */
  markOnPhone?: boolean;
}>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="inline-flex max-w-full pointer-coarse:min-h-10 items-center gap-2 rounded-md border border-surface-ink/6 bg-surface-ink/4 py-1 pr-2 pl-1 text-sm font-semibold text-foreground outline-none hover:bg-surface-ink/7 focus-ring"
          />
        }
      >
        <WorkspaceMark name={workspace.name} />
        <span className={cn('truncate', markOnPhone && 'max-sm:sr-only')}>
          {workspace.name}
        </span>
        <ChevronsUpDownIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-subtle-foreground"
        />
        <span className="sr-only">Switch workspace</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
          {workspaces.filter(isWorkspaceOpenable).map((candidate) => (
            <DropdownMenuLinkItem
              key={candidate.id}
              render={
                <Link
                  to="/w/$workspaceId"
                  params={{ workspaceId: candidate.id }}
                />
              }
            >
              <WorkspaceMark name={candidate.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-foreground">
                  {candidate.name}
                </span>
                <span className="block text-xs text-subtle-foreground capitalize">
                  {STATUS_LABEL[candidate.status] ?? candidate.role}
                </span>
              </span>
              {candidate.id === workspace.id ? (
                <CheckIcon aria-label="Current" className="text-action" />
              ) : null}
            </DropdownMenuLinkItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLinkItem render={<Link to="/workspaces" />}>
          <LayoutGridIcon aria-hidden="true" />
          All workspaces
        </DropdownMenuLinkItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
