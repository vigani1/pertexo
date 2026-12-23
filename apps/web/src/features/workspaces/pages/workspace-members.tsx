import {
  WORKSPACE_PEOPLE_SEARCH_MAX_CHARACTERS,
  type AccessibleWorkspace,
  type UserProfileResponse,
} from '@pertexo/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import { PlusIcon } from 'lucide-react';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { ViewsHeader } from '@/components/patterns/views-header';
import { UnavailablePage } from '@/components/patterns/states/unavailable-page';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { SearchInput } from '@/components/ui/input';
import type { ApiClient } from '@/lib/api/client';
import { InvitationsPanel } from '../components/invitations/invitations-panel';
import { InvitePeopleSheet } from '../components/invitations/invite-people-sheet';
import { MembersPanel } from '../components/members/members-panel';
import { RolesDialog } from '../components/members/roles-dialog';
import type { TeamSearch } from '../model/team-search';
import {
  assignableRoles,
  roleLimitSentence,
  type WorkspaceRole,
} from '../model/workspace-roles';
import { useInvitationCommand } from '../data/mutations/use-invitation-command';
import {
  workspaceInvitationsInfiniteQueryOptions,
  workspaceMembersInfiniteQueryOptions,
} from '../data/workspaces.queries';
import { pluralWord } from '@/lib/format/count';
import { lossOf, type AccessLoss } from '../model/member-access';

/** Why the page can't show the team, if it can't. */
function blockedCopy({
  role,
  canRead,
  losses,
}: Readonly<{
  role: WorkspaceRole;
  canRead: boolean;
  losses: readonly (AccessLoss | undefined)[];
}>): Readonly<{ title: string; description: string }> | undefined {
  if (!canRead)
    return {
      title: 'Workspace members are unavailable',
      description: roleLimitSentence(
        role,
        'member:read',
        'see who’s in this workspace',
      ),
    };
  if (losses.includes('permission'))
    return {
      title: 'Member access was removed',
      description: 'Your role no longer lets you see this workspace’s members.',
    };
  return undefined;
}

function describeInvitationAvailability({
  available,
  failed,
}: Readonly<{ available: boolean | undefined; failed: boolean }>) {
  if (available) return { message: undefined, tone: 'warning' as const };
  if (available === false)
    return {
      message:
        'Invitations are unavailable on this server. Ask the person running Pertexo to set them up.',
      tone: 'warning' as const,
    };
  if (failed)
    return {
      message:
        'Invitation availability couldn’t be checked. Retry in Invitations.',
      tone: 'warning' as const,
    };
  return {
    message: 'Checking invitation availability…',
    tone: 'info' as const,
  };
}

/** The title, who the team is for, and Invite. */
function TeamHeader({
  workspaceName,
  memberCount,
  canManage,
  invitationAvailability,
  onInvite,
  onCompareRoles,
  views,
  filters,
}: Readonly<{
  workspaceName: string;
  /** "12" or "50+" once the members have loaded. */
  memberCount: string;
  canManage: boolean;
  invitationAvailability: ReturnType<typeof describeInvitationAvailability>;
  onInvite: () => void;
  onCompareRoles: () => void;
  views: ReactNode;
  filters: ReactNode;
}>) {
  return (
    <>
      <ViewsHeader
        title="Team"
        description={
          <>
            Who can do what in {workspaceName}.{' '}
            {memberCount === '' ? null : (
              <>
                {memberCount}{' '}
                {pluralWord(Number.parseInt(memberCount, 10), 'member')}.
              </>
            )}
          </>
        }
        views={views}
        filters={filters}
        filtersLabel="Member filters"
        actions={
          <>
            <Button type="button" variant="outline" onClick={onCompareRoles}>
              Compare roles
            </Button>
            {canManage ? (
              <Button
                type="button"
                variant="primary"
                disabled={invitationAvailability.message !== undefined}
                aria-describedby={
                  invitationAvailability.message === undefined
                    ? undefined
                    : 'invitation-availability'
                }
                onClick={onInvite}
              >
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                Invite people
              </Button>
            ) : null}
          </>
        }
      />
      {canManage && invitationAvailability.message !== undefined ? (
        <Notice id="invitation-availability" tone={invitationAvailability.tone}>
          {invitationAvailability.message}
        </Notice>
      ) : null}
    </>
  );
}

/** Members, or the invitations still to be accepted. */
function TeamViews({
  view,
  pendingInvitations,
  onChange,
}: Readonly<{
  view: 'members' | 'invitations';
  pendingInvitations: number;
  onChange: (view: 'members' | 'invitations') => void;
}>) {
  return (
    <ToggleGroup
      aria-label="Show"
      value={[view]}
      onValueChange={([next]) => {
        if (next === 'invitations' || next === 'members') onChange(next);
      }}
    >
      <ToggleGroupItem value="members">Members</ToggleGroupItem>
      <ToggleGroupItem
        value="invitations"
        aria-label={
          pendingInvitations === 0
            ? 'Invitations'
            : `Invitations, ${String(pendingInvitations)} pending`
        }
      >
        Invitations
        {pendingInvitations === 0 ? null : (
          <span className="font-mono text-caption">{pendingInvitations}</span>
        )}
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

type TeamScope = Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
}>;

function useTeamMembers(scope: TeamScope, search: string, enabled: boolean) {
  const members = useInfiniteQuery({
    ...workspaceMembersInfiniteQueryOptions(
      scope.apiClient,
      scope.userId,
      scope.workspaceId,
      search,
    ),
    enabled,
  });
  return {
    members,
    memberItems: members.data?.pages.flatMap((page) => page.items) ?? [],
  };
}

/** Invitations, and whether this server can send any. */
function useTeamInvitations(scope: TeamScope, enabled: boolean) {
  const invitations = useInfiniteQuery({
    ...workspaceInvitationsInfiniteQueryOptions(
      scope.apiClient,
      scope.userId,
      scope.workspaceId,
    ),
    enabled,
  });
  const invitationItems =
    invitations.data?.pages.flatMap((page) => page.items) ?? [];
  const issuanceAvailable = invitations.data?.pages[0]?.issuanceAvailable;
  return {
    invitations,
    invitationItems,
    issuanceAvailable,
    availability: describeInvitationAvailability({
      available: issuanceAvailable,
      failed: invitations.isError,
    }),
    pendingCount: invitationItems.filter((item) => item.status === 'pending')
      .length,
  };
}

/**
 * Who has access and what they can do: members with inline roles, and the
 * invitations people are still to accept as a second view.
 */
export function WorkspaceMembersPage({
  apiClient,
  user,
  workspace,
  search,
  onSearchChange,
}: Readonly<{
  apiClient: ApiClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
  search: TeamSearch;
  onSearchChange: (next: TeamSearch) => void;
}>) {
  const canRead = workspace.capabilities.includes('member:read');
  const canManage = workspace.capabilities.includes('member:manage');
  const [memberSearch, setMemberSearch] = useState('');
  const q = useDeferredValue(memberSearch.trim());
  const { members, memberItems } = useTeamMembers(
    { apiClient, userId: user.id, workspaceId: workspace.id },
    q,
    canRead,
  );
  const {
    invitations,
    invitationItems,
    issuanceAvailable,
    availability,
    pendingCount,
  } = useTeamInvitations(
    { apiClient, userId: user.id, workspaceId: workspace.id },
    canRead && canManage,
  );
  const [commandLoss, setCommandLoss] = useState<AccessLoss>();
  const command = useInvitationCommand({
    apiClient,
    userId: user.id,
    workspaceId: workspace.id,
    onPermissionLost: () => {
      setCommandLoss('permission');
    },
  });
  const losses = [
    commandLoss,
    lossOf({ query: members, notFoundIsLoss: false }),
    lossOf({ query: invitations, notFoundIsLoss: true }),
  ];

  const blocked = blockedCopy({ role: workspace.role, canRead, losses });
  if (blocked !== undefined)
    return <UnavailablePage heading="Team" {...blocked} />;
  const view: TeamSearch = search.tab === undefined ? {} : { tab: search.tab };
  const showsInvitations = canManage && search.tab === 'invitations';
  const memberCount = describeMemberCount(
    q,
    members.data !== undefined,
    memberItems.length,
    members.hasNextPage,
  );
  return (
    <div className="list-page">
      <TeamHeader
        workspaceName={workspace.name}
        memberCount={memberCount}
        canManage={canManage}
        invitationAvailability={availability}
        onInvite={() => {
          onSearchChange({ ...view, invite: true });
        }}
        onCompareRoles={() => {
          onSearchChange({ ...view, roles: true });
        }}
        views={
          canManage ? (
            <TeamViews
              view={showsInvitations ? 'invitations' : 'members'}
              pendingInvitations={pendingCount}
              onChange={(next) => {
                onSearchChange(next === 'invitations' ? { tab: next } : {});
              }}
            />
          ) : null
        }
        filters={
          showsInvitations ? null : (
            <SearchInput
              className="col-span-full w-full sm:w-85"
              placeholder="Find a member by name or email"
              aria-label="Find a member by name or email"
              maxLength={WORKSPACE_PEOPLE_SEARCH_MAX_CHARACTERS}
              value={memberSearch}
              onChange={(event) => {
                setMemberSearch(event.target.value);
              }}
            />
          )
        }
      />
      {showsInvitations ? (
        <InvitationsPanel
          query={invitations}
          invitations={invitationItems}
          command={command}
        />
      ) : (
        <MembersPanel
          apiClient={apiClient}
          user={user}
          workspace={workspace}
          query={members}
          members={memberItems}
          search={q}
        />
      )}
      <RolesDialog
        open={search.roles ?? false}
        yourRole={workspace.role}
        onClose={() => {
          onSearchChange(view);
        }}
      />
      {canManage && (issuanceAvailable ?? false) ? (
        <InvitePeopleSheet
          open={
            (search.invite ?? false) || command.activeAttempt?.kind === 'create'
          }
          roles={assignableRoles(workspace.role)}
          command={command}
          onClose={() => {
            onSearchChange(view);
          }}
        />
      ) : null}
    </div>
  );
}

function describeMemberCount(
  search: string,
  ready: boolean,
  loaded: number,
  hasMore: boolean,
): string {
  if (search !== '' || !ready) return '';
  return `${String(loaded)}${hasMore ? '+' : ''}`;
}
