import { ITEM_KINDS, type ItemKey } from "../catalog/kinds.ts";
import { IDENTIFIER_KEY } from "./identifiers.ts";

const ACTION_KEY: ItemKey = "action";

export const SCREEN_KIND_KEYS: readonly ItemKey[] = ITEM_KINDS.filter(
  (kind) =>
    kind.group !== "Settings" && kind.key !== ACTION_KEY && kind.properties.has(IDENTIFIER_KEY),
).map((kind) => kind.key);
