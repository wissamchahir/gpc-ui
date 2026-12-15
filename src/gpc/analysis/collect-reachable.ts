export function collectReachable(
  roots: Iterable<string>,
  listNext: (name: string) => Iterable<string>,
): Set<string> {
  const reached = new Set<string>();
  const pending = [...roots];
  for (let name = pending.pop(); name !== undefined; name = pending.pop()) {
    if (reached.has(name)) continue;
    reached.add(name);
    pending.push(...listNext(name));
  }
  return reached;
}
