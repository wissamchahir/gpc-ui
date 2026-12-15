import type { ResolvedMenu } from "../../resolve/model.ts";
import { fillGapsInLine } from "../../declarations/fill/gaps.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";

export const buildScreenLines = ({ screens }: ResolvedMenu): string[] => [
  buildNumberArray(
    "SCREENS_FIRST",
    screens.map((screen) => screen.first),
  ),
  buildNumberArray(
    "SCREENS_COUNT",
    screens.map((screen) => screen.count),
  ),
  buildNumberArray(
    "SCREENS_PARENT",
    screens.map((screen) => screen.parent),
  ),
  buildNumberArray(
    "SCREENS_RETURN",
    fillGapsInLine(screens.map((screen, index) => (index === 0 ? null : screen.returnRow))),
  ),
];
