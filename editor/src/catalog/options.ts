import { SCRIPT_KIND, type Kind } from "./kinds.ts";
import type { Property } from "./property.ts";

const ITEM_HIDDEN_KEYS: ReadonlySet<string> = new Set([
  "id",
  "items",
  "pages",
  "buttons",
  "threshold",
  "flip",
]);

const SCRIPT_HIDDEN_KEYS: ReadonlySet<string> = new Set([
  "menu",
  "splash",
  "welcome",
  "status",
  "screenSaver",
  "code",
  "flip",
  "name",
]);

const LAST_KEYS: ReadonlySet<string> = new Set([
  "help",
  "icon",
  "when",
  "whenHelp",
  "only",
  "onlyHelp",
]);

export type Option = readonly [key: string, property: Property];

const rankOf = (key: string): number => (LAST_KEYS.has(key) ? 1 : 0);

export function listOptions(kind: Kind): readonly Option[] {
  const hidden = kind === SCRIPT_KIND ? SCRIPT_HIDDEN_KEYS : ITEM_HIDDEN_KEYS;
  return [...kind.properties]
    .filter(
      ([key, property]) => key !== kind.nameKey && !hidden.has(key) && property.kind !== "hidden",
    )
    .toSorted((first, second) => rankOf(first[0]) - rankOf(second[0]));
}
