import { parseSync } from "oxc-parser";
import { getLineNumber } from "./line-number.ts";

const DISABLE_DIRECTIVE = /^\s*(?:eslint|oxlint)-disable\b/;

export const findDisableDirectiveLines = (source: string, path: string): number[] => {
  if (!source.includes("lint-disable")) return [];
  return parseSync(path, source)
    .comments.filter((comment) => DISABLE_DIRECTIVE.test(comment.value))
    .map((comment) => getLineNumber(source, comment.start));
};
