import type { ResolvedMenu } from "../../../resolve/model.ts";
import { buildFittedLengthArray } from "../../../declarations/arrays.ts";
import { findHints } from "./text.ts";

export const buildHintLengthLines = ({ items }: ResolvedMenu): string[] => [
  buildFittedLengthArray("ITEMS_HINT_LENGTH", findHints(items)),
];
