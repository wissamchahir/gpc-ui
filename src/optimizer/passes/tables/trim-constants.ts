import { listUserExpressions, mapTopLevels } from "../../syntax/user-top-levels.ts";
import { getSingleIndex } from "../../folding/fold.ts";
import { mapExpressionTree } from "../../../gpc/traverse.ts";
import { createNumber, isNumber } from "../../syntax/create-nodes.ts";
import { isNumericTableType, readFirstIndexValue } from "../../syntax/numeric-tables.ts";
import type { TopLevel } from "../../../gpc/ast.ts";

export function trimConstantTables(topLevels: TopLevel[]): TopLevel[] {
  const tables = new Map<string, number>();
  for (const topLevel of topLevels)
    if (
      topLevel.kind === "const" &&
      topLevel.dimensions === 1 &&
      Array.isArray(topLevel.value) &&
      isNumericTableType(topLevel.type)
    )
      tables.set(topLevel.name, topLevel.value.length);
  const used = new Map<string, Set<number>>();
  const bad = new Set<string>();
  listUserExpressions(topLevels, (expression) =>
    mapExpressionTree(expression, (node) => {
      if (node.kind === "index" && tables.has(node.name)) {
        const sole = getSingleIndex(node);
        const length = tables.get(node.name);
        if (
          sole &&
          isNumber(sole) &&
          length !== undefined &&
          sole.value >= 0 &&
          sole.value < length
        )
          used.set(node.name, (used.get(node.name) ?? new Set()).add(sole.value));
        else bad.add(node.name);
      }
      if (node.kind === "identifier" && tables.has(node.name)) bad.add(node.name);
      return node;
    }),
  );
  const trimmed = new Map<string, number[]>();
  for (const [name, positions] of used) {
    if (bad.has(name) || positions.size === tables.get(name)) continue;
    trimmed.set(
      name,
      [...positions].sort((left, right) => left - right),
    );
  }
  if (!trimmed.size) return topLevels;
  const output = mapTopLevels(topLevels, (expression) =>
    mapExpressionTree(expression, (node) => {
      if (node.kind !== "index") return node;
      const kept = trimmed.get(node.name);
      if (!kept) return node;
      const value = readFirstIndexValue(node);
      return {
        ...node,
        index: [createNumber(typeof value === "number" ? kept.indexOf(value) : -1)],
      };
    }),
  );
  return output.map((topLevel): TopLevel => {
    if (topLevel.kind !== "const") return topLevel;
    const positions = trimmed.get(topLevel.name);
    const original = topLevel.value;
    if (!positions || !Array.isArray(original)) return topLevel;
    return {
      ...topLevel,
      value: positions.flatMap((position) => {
        const value = original[position];
        return value === undefined ? [] : [value];
      }),
      isSizeGiven: false,
    };
  });
}
