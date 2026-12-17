import type { Choice } from "../spec/choice.ts";
import type { Field } from "../spec/field.ts";
import type { Values } from "../translation/values.ts";

export function listAvailableOptions(
  kindKey: string,
  field: Field & { readonly options: readonly Choice[] },
  values: Values,
): readonly Choice[] {
  const columns = values["columns"];
  if (kindKey !== "text" || field.key !== "align" || (typeof columns === "number" && columns > 1))
    return field.options;
  return field.options.filter(
    (option) => option.value === values[field.key] || option.value !== "right",
  );
}
