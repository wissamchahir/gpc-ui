import type { Field } from "./field.ts";

export function listFieldKeys(field: Field): readonly string[] {
  if (field.control === "range") return [field.minimumKey, field.maximumKey];
  if (field.control === "table") return [field.key, field.rowsKey];
  return [field.key];
}
