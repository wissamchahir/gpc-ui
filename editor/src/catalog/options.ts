import { IDENTIFIER_KEY } from "../document/identifiers.ts";
import { ITEMS_KEY, MENU_KEY, PAGES_KEY } from "../document/structure.ts";
import { SCRIPT_KIND, type Kind } from "./kinds.ts";
import type { Property } from "./property.ts";

const ITEM_HIDDEN_KEYS: ReadonlySet<string> = new Set([
  IDENTIFIER_KEY,
  ITEMS_KEY,
  PAGES_KEY,
  "buttons",
  "threshold",
  "flip",
]);

const SCRIPT_HIDDEN_KEYS: ReadonlySet<string> = new Set([
  MENU_KEY,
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

export type KindOption = readonly [key: string, property: Property];

const readRank = (key: string): number => (LAST_KEYS.has(key) ? 1 : 0);

export function listOptions(kind: Kind): readonly KindOption[] {
  const hidden = kind === SCRIPT_KIND ? SCRIPT_HIDDEN_KEYS : ITEM_HIDDEN_KEYS;
  return [...kind.properties]
    .filter(
      ([key, property]) => key !== kind.nameKey && !hidden.has(key) && property.kind !== "hidden",
    )
    .toSorted((first, second) => readRank(first[0]) - readRank(second[0]));
}
