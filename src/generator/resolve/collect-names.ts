const NAMED_KINDS: readonly string[] = ["identifier", "index", "call"];

function* walkNames(value: unknown): Generator<string> {
  if (Array.isArray(value)) {
    for (const entry of value) yield* walkNames(entry);
    return;
  }
  if (typeof value !== "object" || value === null) return;
  const kind = "kind" in value ? value.kind : undefined;
  const name = "name" in value ? value.name : undefined;
  if (typeof kind === "string" && NAMED_KINDS.includes(kind) && typeof name === "string")
    yield name;
  for (const entry of Object.values(value)) yield* walkNames(entry);
}

export const collectNames = (value: unknown): Set<string> => new Set(walkNames(value));
