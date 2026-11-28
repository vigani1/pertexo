export function memberAttributionLabel(
  person: Readonly<{ displayName: string }> | null,
): string {
  return person?.displayName ?? 'A former member';
}
