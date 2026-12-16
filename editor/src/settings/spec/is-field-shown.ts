import type { Field } from "./field.ts";
import { readFallback } from "./read-fallback.ts";

export function isFieldShown(
  field: Field,
  fields: readonly Field[],
  values: Readonly<Record<string, unknown>>,
): boolean {
  if (field.showWhen === undefined) return true;
  const value = values[field.showWhen.key] ?? readFallback(fields, field.showWhen.key);
  return value === field.showWhen.is;
}
