import { listUserExpressions, mapTopLevels } from "../../syntax/user-top-levels.ts";
import { mapExpressionTree } from "../../../gpc/traverse.ts";
import { createNumber, isNumber } from "../../syntax/create-nodes.ts";
import { getNumericValues, getSmallestType } from "../../syntax/numeric-tables.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

const WHOLE_TABLE_READ_WEIGHT = 1000;

export function absorbOffsets(topLevels: TopLevel[]): TopLevel[] {
  const tables = new Set<string>();
  for (const topLevel of topLevels)
    if (
      topLevel.kind === "const" &&
      topLevel.dimensions === 1 &&
      getNumericValues(topLevel.value) !== undefined
    )
      tables.add(topLevel.name);
  const reads = new Map<string, number>();
  const offsets = new Map<string, number[]>();
  const getOffset = (node: Expression): { name: string; amount: number } | undefined => {
    if (node.kind !== "binary" || node.operator !== "+") return undefined;
    if (node.right.kind === "index" && tables.has(node.right.name) && isNumber(node.left))
      return { name: node.right.name, amount: node.left.value };
    if (node.left.kind === "index" && tables.has(node.left.name) && isNumber(node.right))
      return { name: node.left.name, amount: node.right.value };
    return undefined;
  };
  listUserExpressions(topLevels, (expression) =>
    mapExpressionTree(expression, (node) => {
      if ((node.kind === "index" || node.kind === "identifier") && tables.has(node.name))
        reads.set(
          node.name,
          (reads.get(node.name) ?? 0) + (node.kind === "identifier" ? WHOLE_TABLE_READ_WEIGHT : 1),
        );
      const found = getOffset(node);
      if (found) offsets.set(found.name, [...(offsets.get(found.name) ?? []), found.amount]);
      return node;
    }),
  );
  const shifts = new Map<string, number>();
  for (const [name, amounts] of offsets) {
    const [first] = amounts;
    if (
      first !== undefined &&
      amounts.length === reads.get(name) &&
      amounts.every((amount) => amount === first)
    )
      shifts.set(name, first);
  }
  if (!shifts.size) return topLevels;
  const output = mapTopLevels(topLevels, (expression) =>
    mapExpressionTree(expression, (node) => {
      const found = getOffset(node);
      if (!found || !shifts.has(found.name) || node.kind !== "binary") return node;
      return node.right.kind === "index" ? node.right : node.left;
    }),
  );
  return output.map((topLevel): TopLevel => {
    if (topLevel.kind !== "const") return topLevel;
    const shift = shifts.get(topLevel.name);
    const numbers = getNumericValues(topLevel.value);
    if (shift === undefined || !numbers) return topLevel;
    const values = numbers.map((value) => value + shift);
    return {
      ...topLevel,
      type: getSmallestType(values),
      value: values.map((value) => createNumber(value)),
    };
  });
}
