const NO_SHARED_VALUE = 0;

export function fillGapsInLine(targets: (number | null)[]): number[] {
  const offsets = targets
    .map((target, row) => (target === null ? null : target - row))
    .filter((offset): offset is number => offset !== null);
  const [firstOffset] = offsets;
  if (
    firstOffset !== undefined &&
    offsets.length > 1 &&
    offsets.every((offset) => offset === firstOffset)
  )
    return targets.map((_target, row) => row + firstOffset);
  return fillGapsWithShared(targets);
}
export function fillGapsWithShared<Value extends number | undefined>(
  values: readonly (Value | null)[],
): (Value | typeof NO_SHARED_VALUE)[] {
  const known = values.filter((value) => value !== null);
  const first = known.values().next();
  const shared =
    !first.done && known.every((value) => value === first.value) ? first.value : NO_SHARED_VALUE;
  return values.map((value) => value ?? shared);
}
