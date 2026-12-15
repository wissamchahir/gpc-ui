const DRAWING_KEYS: readonly string[] = ["drawing", "screenDrawing"];

export function removeDrawing(value: object): object;
export function removeDrawing(value: unknown): unknown;
export function removeDrawing(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(removeDrawing);
  if (typeof value !== "object" || value === null) return value;
  const copy: Record<string, unknown> = {};
  const entries: [string, unknown][] = Object.entries(value);
  for (const [key, inner] of entries) {
    if (!DRAWING_KEYS.includes(key)) copy[key] = removeDrawing(inner);
  }
  return copy;
}
