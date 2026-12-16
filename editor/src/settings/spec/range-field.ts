import type { Field } from "./field.ts";

export const createRangeField = (
  description: string,
  placeholders: readonly [string, string],
): Field => ({
  key: "minimum",
  label: "Range",
  description,
  control: "range",
  minimumKey: "minimum",
  maximumKey: "maximum",
  placeholders,
});
