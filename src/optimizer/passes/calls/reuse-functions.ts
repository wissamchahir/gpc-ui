import { isUserTopLevel } from "../../syntax/user-top-levels.ts";
import { weighExpression } from "../../expression/weight.ts";
import { getShape } from "../../expression/shape.ts";
import { mapOuter, mapStatement } from "../../../gpc/traverse.ts";
import { NO_POSITION } from "../../syntax/create-nodes.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

const MINIMUM_REUSED_WEIGHT = 6;

export function reuseFunctions(
  topLevels: TopLevel[],
  facts: Pick<Facts, "functions" | "pureFunctions">,
): TopLevel[] {
  const bodies = new Map<string, string>();
  for (const [name, callee] of facts.functions) {
    const [first] = callee.body;
    const only = callee.body.length === 1 && first?.kind === "return" ? first.value : null;
    if (
      callee.parameters.length ||
      !only ||
      !facts.pureFunctions.has(name) ||
      weighExpression(only) < MINIMUM_REUSED_WEIGHT
    )
      continue;
    bodies.set(getShape(only), name);
  }
  if (!bodies.size) return topLevels;
  return topLevels.map((topLevel) => {
    if (!isUserTopLevel(topLevel)) return topLevel;
    const own = topLevel.kind === "function" ? topLevel.name : undefined;
    const swapBody = (expression: Expression): Expression =>
      mapOuter(expression, (node) => {
        const name =
          node.kind === "conditional" || node.kind === "binary"
            ? bodies.get(getShape(node))
            : undefined;
        return name && name !== own
          ? { kind: "call", name, argumentList: [], ...NO_POSITION }
          : undefined;
      });
    return {
      ...topLevel,
      body: topLevel.body.map((statement) => mapStatement(statement, { mapExpression: swapBody })),
    };
  });
}
