import { collectDeclaredNames } from "../../../gpc/declared-names.ts";
import { COLLISION_SUFFIX } from "../../syntax/user-top-levels.ts";
import { mapExpressionTree, mapStatement } from "../../../gpc/traverse.ts";
import { createIdentifier } from "../../syntax/create-nodes.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

const PARAMETER_SUFFIX = "_parameter";

export function separateParameters(topLevels: TopLevel[]): TopLevel[] {
  const taken = collectDeclaredNames(topLevels);
  const renameVariable = (expression: Expression, from: string, replacement: string): Expression =>
    mapExpressionTree(expression, (node) => {
      if (node.kind === "identifier" && node.name === from) return createIdentifier(replacement);
      if (
        (node.kind === "assign" || node.kind === "update") &&
        node.target.kind === "identifier" &&
        node.target.name === from
      )
        return { ...node, target: createIdentifier(replacement) };
      return node;
    });
  return topLevels.map((topLevel): TopLevel => {
    if (topLevel.kind !== "function") return topLevel;
    let current = topLevel;
    for (const parameter of topLevel.parameters) {
      if (!taken.has(parameter.name)) continue;
      let fresh = `${parameter.name}${PARAMETER_SUFFIX}`;
      while (taken.has(fresh)) fresh += COLLISION_SUFFIX;
      taken.add(fresh);
      const body = current.body.map((statement) =>
        mapStatement(statement, {
          mapExpression: (expression) => renameVariable(expression, parameter.name, fresh),
        }),
      );
      current = {
        ...current,
        parameters: current.parameters.map((other) =>
          other.name === parameter.name ? { ...other, name: fresh } : other,
        ),
        body,
      };
    }
    return current;
  });
}
