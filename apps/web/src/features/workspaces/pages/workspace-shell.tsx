import type { ReactNode, Ref } from 'react';
import { cn } from '@/lib/class-names';
import type {
  AccessibleWorkspace,
  UserProfileResponse,
} from '@pertexo/contracts';
import { Link } from '@tanstack/react-router';
import {
  LayoutGridIcon,
  LogOutIcon,
  SearchIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import { AppearanceChoice } from '@/components/patterns/appearance/choice';
import { Button } from '@/components/ui/button';
import { AccountMenu } from '../components/shell/account-menu';
import { ShellBreadcrumb } from '../components/shell/breadcrumb';
import { pageNamesItself } from '../components/shell/crumb-trail';
import { WorkspaceBanners } from '../components/shell/workspace-banners';
import { WorkspaceMobileBar } from '../components/shell/workspace-mobile-bar';
import { WorkspaceSpine } from '../components/shell/workspace-spine';
import { WorkspaceSwitcher } from '../components/shell/workspace-switcher';

const moreLinkClass =
  'flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-sm text-muted-foreground hover:bg-surface-ink/5 hover:text-foreground [&_svg]:size-4';

type WorkspaceShellProps = Readonly<{
  layout?: 'page' | 'workflow' | undefined;
  /** Runs running right now; undefined when the role can't read runs. */
  liveRunCount: number | undefined;
  /** Unread inbox notices; undefined when the role has no inbox. */
  unreadNoticeCount: number | undefined;
  /** The Inbox destination on the spine and on the phone bar. */
  inboxRefs?: Readonly<{
    spine: Ref<HTMLAnchorElement>;
    bar: Ref<HTMLAnchorElement>;
  }>;
  /** Steps after the workspace in the breadcrumb, outermost first. */
  crumbs: readonly Readonly<{ key: string; label: ReactNode }>[];
  onOpenSearch: () => void;
  children: ReactNode;
  scope: Readonly<{
    user: UserProfileResponse;
    workspace: AccessibleWorkspace;
    workspaces: readonly AccessibleWorkspace[];
  }>;
  session: Readonly<{ logoutPending: boolean; onLogout: () => void }>;
}>;

/**
 * The workspace frame: floating spine (bottom bar on phones), a breadcrumb
 * rooted at the in-place workspace switcher, lasting-state banners and the
 * page. It stays mounted while people move between pages.
 */
export function WorkspaceShell({
  layout = 'page',
  liveRunCount,
  unreadNoticeCount,
  inboxRefs,
  crumbs,
  onOpenSearch,
  children,
  scope,
  session,
}: WorkspaceShellProps) {
  const { user, workspace, workspaces } = scope;

  const { logoutPending, onLogout } = session;

  return (
    <div className="relative min-h-svh">
      <WorkspaceSpine
        workspace={workspace}
        liveRunCount={liveRunCount}
        unreadNoticeCount={unreadNoticeCount}
        inboxRef={inboxRefs?.spine}
        onOpenSearch={onOpenSearch}
        account={
          <AccountMenu
            user={user}
            workspaceId={workspace.id}
            logoutPending={logoutPending}
            onLogout={onLogout}
          />
        }
      />
      <div className="relative min-w-0 md:pl-21">
        {layout === 'page' ? (
          <>
            {/* The breadcrumb, banners and page share one column, so on a wide
            screen the breadcrumb lines up with the title under it. */}
            <header className="mx-auto flex w-full max-w-368 items-center gap-2 px-4 pt-4 sm:px-6 md:px-8 md:pt-5">
              <ShellBreadcrumb
                root={
                  <WorkspaceSwitcher
                    workspace={workspace}
                    workspaces={workspaces}
                    markOnPhone={crumbs.length > 1 && !pageNamesItself(crumbs)}
                  />
                }
                crumbs={crumbs}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Search"
                className="md:hidden"
                onClick={onOpenSearch}
              >
                <SearchIcon aria-hidden="true" />
              </Button>
            </header>
            <div className="mx-auto mt-3 w-full max-w-368 px-4 empty:hidden sm:px-6 md:px-8">
              <WorkspaceBanners workspace={workspace} />
            </div>
          </>
        ) : null}
        <main
          id="main"
          className={
            layout === 'workflow'
              ? 'min-w-0 pb-20 md:pb-0'
              : 'mx-auto w-full max-w-368 min-w-0 px-4 pt-6 pb-32 sm:px-6 md:px-8 md:pb-16'
          }
        >
          {children}
        </main>
      </div>
      <WorkspaceMobileBar
        workspace={workspace}
        liveRunCount={liveRunCount}
        unreadNoticeCount={unreadNoticeCount}
        inboxRef={inboxRefs?.bar}
        more={
          <>
            <Link
              to="/w/$workspaceId/account"
              params={{ workspaceId: workspace.id }}
              className={moreLinkClass}
            >
              <ShieldCheckIcon aria-hidden="true" />
              Account &amp; security
            </Link>
            <Link to="/workspaces" className={moreLinkClass}>
              <LayoutGridIcon aria-hidden="true" />
              All workspaces
            </Link>
            <div className="px-2 py-3">
              <AppearanceChoice />
            </div>
            {/* Red like Sign out in every other menu. */}
            <button
              type="button"
              disabled={logoutPending}
              className={cn(
                moreLinkClass,
                'text-destructive hover:bg-destructive/10 hover:text-destructive',
              )}
              onClick={onLogout}
            >
              <LogOutIcon aria-hidden="true" />
              {logoutPending ? 'Signing out…' : 'Sign out'}
            </button>
          </>
        }
      />
    </div>
  );
}
