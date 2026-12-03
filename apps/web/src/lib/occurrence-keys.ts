/** Gives repeated values distinct list keys without tying them to other rows' positions. */
export function withOccurrenceKeys<Item>(
  items: readonly Item[],
  identity: (item: Item) => string,
) {
  const counts = new Map<string, number>();
  return items.map((item) => {
    const id = identity(item);
    const occurrence = counts.get(id) ?? 0;
    counts.set(id, occurrence + 1);
    return { item, key: JSON.stringify([id, occurrence]) };
  });
}
