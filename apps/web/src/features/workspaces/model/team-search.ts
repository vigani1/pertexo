/** The Team page's URL state: the open view and the lens over it. */
export type TeamSearch = Readonly<{
  tab?: 'invitations';
  invite?: true;
  /** The role comparison is open. */
  roles?: true;
}>;

function isOn(value: unknown): boolean {
  return value === true || value === 'true' || value === 1;
}

export function parseTeamSearch(
  search: Readonly<Record<string, unknown>>,
): TeamSearch {
  return {
    ...(search.tab === 'invitations' ? { tab: 'invitations' } : {}),
    ...(isOn(search.invite) ? { invite: true } : {}),
    ...(isOn(search.roles) ? { roles: true } : {}),
  };
}
