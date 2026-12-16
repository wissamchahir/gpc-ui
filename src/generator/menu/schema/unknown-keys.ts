import { mention } from "../mention.ts";
import { mentionList } from "../mention.ts";
import { findClosest, UNKNOWN_KEY } from "./suggest-key.ts";

const MAXIMUM_LISTED_NAMES = 12;

export const describeUnknownKey = (
  key: string,
  known: readonly string[],
  present: readonly string[],
): string => {
  const near = findClosest(key, known);
  const unused = known.filter((name) => !present.includes(name));
  const hint = near
    ? ` Did you mean ${mention(near)}?`
    : unused.length > 0 && unused.length <= MAXIMUM_LISTED_NAMES
      ? ` Here you can use ${mentionList(unused)}.`
      : "";
  return `${mention(key)} ${UNKNOWN_KEY}.${hint}`;
};
