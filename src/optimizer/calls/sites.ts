import { isUserTopLevel } from "../syntax/user-top-levels.ts";
import type { Facts } from "../analysis/facts.ts";
import { isNumber } from "../syntax/create-nodes.ts";
import type { Expression, TopLevel } from "../../gpc/ast.ts";
import { forEachExpression, mapExpressionTree } from "../../gpc/traverse.ts";

export function collectCallSites(
  topLevels: TopLevel[],
  facts: Pick<Facts, "functions">,
  live: ReadonlySet<string>,
): Map<string, Expression[][]> {
  const sites = new Map<string, Expression[][]>();
  for (const topLevel of topLevels) {
    if (!isUserTopLevel(topLevel) || (topLevel.kind === "function" && !live.has(topLevel.name)))
      continue;
    forEachExpression(topLevel.body, (expression) =>
      mapExpressionTree(expression, (node) => {
        if (node.kind === "call" && facts.functions.has(node.name))
          sites.set(node.name, [...(sites.get(node.name) ?? []), node.argumentList]);
        return node;
      }),
    );
  }
  return sites;
}

export const getSignature = (argumentList: readonly Expression[]): string =>
  argumentList.map((argument) => (isNumber(argument) ? String(argument.value) : "*")).join(",");
