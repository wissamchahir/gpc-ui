import { listUserExpressions, mapTopLevels } from "../../syntax/user-top-levels.ts";
import { getSingleIndex } from "../../folding/fold.ts";
import { mapExpressionTree } from "../../../gpc/traverse.ts";
import { visitExpression } from "../../analysis/visit-expression.ts";
import { createIdentifier, isNumber } from "../../syntax/create-nodes.ts";
import { readFirstIndexValue } from "../../syntax/numeric-tables.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

export function scalarizeArrays(
  topLevels: TopLevel[],
  facts: Pick<Facts, "arraySizes">,
): TopLevel[] {
  const usedPositions = new Map<string, Set<number>>();
  const unsafeNames = new Set<string>();
  const recordIndexUse = (node: Expression) => {
    if (node.kind === "index" && facts.arraySizes.has(node.name)) {
      const sole = getSingleIndex(node);
      if (sole && isNumber(sole)) {
        const valueSet = usedPositions.get(node.name) ?? new Set();
        valueSet.add(sole.value);
        usedPositions.set(node.name, valueSet);
      } else unsafeNames.add(node.name);
    }
  };
  listUserExpressions(topLevels, (expression) =>
    mapExpressionTree(expression, (node) => {
      recordIndexUse(node);
      if ((node.kind === "assign" || node.kind === "update") && node.target.kind === "index")
        recordIndexUse(node.target);
      return node;
    }),
  );
  listUserExpressions(topLevels, (expression) =>
    visitExpression(expression, {
      read: (name) => {
        if (facts.arraySizes.has(name) && !usedPositions.has(name)) unsafeNames.add(name);
      },
    }),
  );
  const names = [...facts.arraySizes]
    .filter(
      ([name, size]) =>
        !unsafeNames.has(name) &&
        size > 0 &&
        (size === 1 ||
          ![...(usedPositions.get(name) ?? [])].some((index) => index < 0 || index >= size)),
    )
    .map(([name]) => name);
  if (!names.length) return topLevels;
  const getVariableName = (name: string, index: number | string | undefined) =>
    facts.arraySizes.get(name) === 1 ? name : `${name}_${String(index)}`;
  const rewriteNode = (expression: Expression): Expression => {
    if (expression.kind === "index" && names.includes(expression.name))
      return createIdentifier(getVariableName(expression.name, readFirstIndexValue(expression)));
    if (
      (expression.kind === "assign" || expression.kind === "update") &&
      expression.target.kind === "index" &&
      names.includes(expression.target.name)
    )
      return {
        ...expression,
        target: createIdentifier(
          getVariableName(expression.target.name, readFirstIndexValue(expression.target)),
        ),
      };
    return expression;
  };
  const output = mapTopLevels(topLevels, (expression) =>
    mapExpressionTree(expression, rewriteNode),
  );
  return output.flatMap((topLevel): TopLevel[] => {
    if (topLevel.kind !== "variable") return [topLevel];
    const items = topLevel.declaration.items.flatMap((item) => {
      if (!names.includes(item.name)) return [item];
      return [
        ...new Set(
          [...(usedPositions.get(item.name) ?? [])]
            .sort((left, right) => left - right)
            .map((position) => getVariableName(item.name, position)),
        ),
      ].map((name) => ({ ...item, name, size: null, isArray: false }));
    });
    return [{ ...topLevel, declaration: { ...topLevel.declaration, items } }];
  });
}
