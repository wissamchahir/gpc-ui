import { mapTopLevels } from "../../syntax/user-top-levels.ts";
import { mapExpressionTree } from "../../../gpc/traverse.ts";
import { getNumericValues } from "../../syntax/numeric-tables.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { TopLevel } from "../../../gpc/ast.ts";

export function mergeIdenticalTables(
  topLevels: TopLevel[],
  facts: Pick<Facts, "pinned">,
): TopLevel[] {
  const firstNameByKey = new Map<string, string>();
  const renamed = new Map<string, string>();
  for (const topLevel of topLevels) {
    if (topLevel.kind !== "const" || topLevel.dimensions !== 1 || !Array.isArray(topLevel.value))
      continue;
    const values = getNumericValues(topLevel.value);
    if (!values) continue;
    const key = `${topLevel.type}:${values.join(",")}`;
    const kept = firstNameByKey.get(key);
    if (kept === undefined) firstNameByKey.set(key, topLevel.name);
    else if (!facts.pinned.has(topLevel.name)) renamed.set(topLevel.name, kept);
  }
  if (!renamed.size) return topLevels;
  return mapTopLevels(topLevels, (expression) =>
    mapExpressionTree(expression, (node) => {
      const target = node.kind === "index" ? renamed.get(node.name) : undefined;
      return node.kind === "index" && target !== undefined ? { ...node, name: target } : node;
    }),
  );
}
