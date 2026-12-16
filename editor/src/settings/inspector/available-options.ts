import type { Choice } from "../spec/choice.ts";
import type { Field } from "../spec/field.ts";
import type { MenuFile } from "../../document/menu-file.ts";
import type { Values } from "../translation/values.ts";

type Restriction = {
  readonly kindKey: string;
  readonly fieldKey: string;
  readonly excluded: string;
  readonly isAllowed: (file: MenuFile, values: Values) => boolean;
};

const isCountAbove = (value: unknown, minimum: number): boolean =>
  typeof value === "number" && value > minimum;

const RESTRICTIONS: readonly Restriction[] = [
  {
    kindKey: "text",
    fieldKey: "align",
    excluded: "right",
    isAllowed: (_file, values) => isCountAbove(values["columns"], 1),
  },
  {
    kindKey: "status",
    fieldKey: "layout",
    excluded: "big",
    isAllowed: (_file, values) => Array.isArray(values["show"]) && values["show"].length === 1,
  },
  {
    kindKey: "status",
    fieldKey: "title",
    excluded: "profile",
    isAllowed: (file) => file["profiles"] !== undefined,
  },
  {
    kindKey: "screenSaver",
    fieldKey: "show",
    excluded: "status",
    isAllowed: (file) => file["status"] !== undefined && file["status"] !== false,
  },
];

export function listAvailableOptions(
  kindKey: string,
  field: Field & { readonly options: readonly Choice[] },
  file: MenuFile,
  values: Values,
): readonly Choice[] {
  const restricted = RESTRICTIONS.filter(
    (restriction) => restriction.kindKey === kindKey && restriction.fieldKey === field.key,
  );
  return field.options.filter(
    (option) =>
      option.value === values[field.key] ||
      restricted.every(
        (restriction) =>
          restriction.excluded !== option.value || restriction.isAllowed(file, values),
      ),
  );
}
