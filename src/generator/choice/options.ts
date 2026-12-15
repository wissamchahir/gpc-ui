import type { ResolvedMenu } from "../resolve/model.ts";
import { buildFittedLengthArray, buildStringArray } from "../declarations/arrays.ts";

export const buildOptionTextLines = ({ options }: ResolvedMenu): string[] => [
  buildStringArray("OPTION_TEXT", options),
  buildFittedLengthArray("OPTION_LENGTH", options),
];
