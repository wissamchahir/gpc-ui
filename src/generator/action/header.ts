import { THENS } from "../menu/schema/then.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export const buildActionThenLines = ({ items }: ResolvedMenu): string[] => [
  buildNumberArray(
    "ITEMS_ACTION",
    items.map((item) => item.action),
  ),
  ...THENS.map((name, index) => `define THEN_${name.toUpperCase()} = ${index};`),
  `define HAS_FOLLOW_UP_ACTIONS = ${encodeFlag(items.some((item) => item.then !== THENS.indexOf("stay")))};`,
  buildNumberArray(
    "ITEMS_THEN",
    items.map((item) => item.then),
  ),
];
