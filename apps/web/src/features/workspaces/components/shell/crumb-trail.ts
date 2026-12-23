import type { ReactNode } from 'react';

/** One step of the trail after the workspace; the last is the page. */
export type TrailCrumb = Readonly<{ key: string; label: ReactNode }>;

/**
 * Whether the page already names its own section, so the trail doesn't: the
 * Settings rail marks it on a wide screen and the section picker on a phone.
 */
export function pageNamesItself(crumbs: readonly TrailCrumb[]): boolean {
  return crumbs.length === 2 && crumbs[0]?.key === 'settings';
}
