import type { Facts } from "../../analysis/facts.ts";
import type { TopLevel } from "../../../gpc/ast.ts";

export function convertSingleStrings(
  topLevels: TopLevel[],
  facts: Pick<Facts, "singleStrings">,
): TopLevel[] {
  return topLevels.map((topLevel): TopLevel => {
    if (
      topLevel.kind !== "const" ||
      !facts.singleStrings.has(topLevel.name) ||
      !Array.isArray(topLevel.value)
    )
      return topLevel;
    const [value] = topLevel.value;
    return value === undefined ? topLevel : { ...topLevel, dimensions: 0, value };
  });
}
