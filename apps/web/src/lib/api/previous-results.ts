import { isAccessLost } from './error-copy';

/** Keep a previous page during a filter change within the same read scope. */
export function previousResults(scope: readonly unknown[]) {
  return <Data>(
    data: Data | undefined,
    previous:
      | Readonly<{
          queryKey: readonly unknown[];
          state: Readonly<{ error: unknown }>;
        }>
      | undefined,
  ): Data | undefined => {
    if (
      previous === undefined ||
      isAccessLost(previous.state.error) ||
      !scope.every((part, index) => previous.queryKey[index] === part)
    )
      return undefined;
    return data;
  };
}
