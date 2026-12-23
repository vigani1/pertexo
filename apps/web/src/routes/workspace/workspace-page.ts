import type { AccessibleWorkspace } from '@pertexo/contracts';
import { pageTitle } from '../root/page-title';
import { warmPrefetches, type RouterContext } from '../root/route-context';

type WorkspacePageContext = RouterContext &
  Readonly<{ workspace: AccessibleWorkspace }>;

/** The breadcrumb and document title always name the same workspace page. */
export function workspacePage(name: string) {
  return {
    // A live workspace uses navigation progress while its next page is readying.
    // The scope guard still owns the cold-start screen and access decisions.
    pendingMs: Number.POSITIVE_INFINITY,
    staticData: { crumb: name },
    head: ({
      match,
    }: Readonly<{
      match: Readonly<{
        context: Readonly<{ workspace: Readonly<{ name: string }> }>;
      }>;
    }>) => ({
      meta: [{ title: pageTitle(name, match.context.workspace.name) }],
    }),
  };
}

/** Gate optional warming before loading its factories or starting any reads. */
export async function warmWorkspacePage(
  context: WorkspacePageContext,
  capability: AccessibleWorkspace['capabilities'][number],
  reads: () => Promise<readonly Promise<unknown>[]>,
): Promise<void> {
  if (!context.workspace.capabilities.includes(capability)) return;
  warmPrefetches(context, await reads());
}
