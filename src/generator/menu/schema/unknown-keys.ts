import { formatQuotedList } from "../../words/quoted-list.ts";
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
    ? `; did you mean "${near}"?`
    : unused.length > 0 && unused.length <= MAXIMUM_LISTED_NAMES
      ? `; here it can have ${formatQuotedList(unused)}`
      : "";
  return `"${key}" ${UNKNOWN_KEY} GPC UI knows here, so it would do nothing${hint}`;
};
