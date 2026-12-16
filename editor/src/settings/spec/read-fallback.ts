import type { Field } from "./field.ts";

export function readFallback(fields: readonly Field[], key: string): unknown {
  const field = fields.find((candidate) => candidate.key === key);
  if (field === undefined) return undefined;
  if ("fallback" in field) return field.fallback;
  return field.control === "switch" ? false : undefined;
}
