import { useMatchRoute } from '@tanstack/react-router';
import type { SpineDestination } from '../components/shell/spine-destinations';

/** Whether the open page is one the destination includes, like Requests in Inbox. */
export function useIncludedPage(
  workspaceId: string,
  destination: SpineDestination,
): boolean {
  const matchRoute = useMatchRoute();
  return (destination.includes ?? []).some((to) =>
    Boolean(matchRoute({ to, params: { workspaceId }, fuzzy: true })),
  );
}
