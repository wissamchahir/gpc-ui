export function moveEntry<Entry>(
  entries: readonly Entry[],
  index: number,
  offset: number,
): readonly Entry[] | null {
  const target = index + offset;
  const moved = entries[index];
  const swapped = entries[target];
  if (moved === undefined || swapped === undefined) return null;
  return entries.with(index, swapped).with(target, moved);
}
