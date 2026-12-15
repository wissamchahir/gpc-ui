import { isUserTopLevel } from "../syntax/user-top-levels.ts";
import { forEachExpression } from "../../gpc/traverse.ts";
import { collectReachable } from "../../gpc/analysis/collect-reachable.ts";
import { visitExpression } from "../analysis/visit-expression.ts";
import type { Facts } from "../analysis/facts.ts";
import type { Statement, TopLevel } from "../../gpc/ast.ts";

type RequiredFacts = Pick<Facts, "functions" | "pinned">;

export function findReachableFunctions(topLevels: TopLevel[], facts: RequiredFacts): Set<string> {
  const listCallees = (body: Statement[]): string[] => {
    const callees: string[] = [];
    forEachExpression(body, (expression) =>
      visitExpression(expression, {
        call: (name) => {
          if (facts.functions.has(name)) callees.push(name);
        },
      }),
    );
    return callees;
  };
  const roots = [
    ...topLevels.flatMap((topLevel) =>
      isUserTopLevel(topLevel) && topLevel.kind !== "function" ? listCallees(topLevel.body) : [],
    ),
    ...[...facts.pinned].filter((name) => facts.functions.has(name)),
  ];
  return collectReachable(roots, (name) => listCallees(facts.functions.get(name)?.body ?? []));
}

export function dropUnreachable(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  const live = findReachableFunctions(topLevels, facts);
  return topLevels.filter((topLevel) => topLevel.kind !== "function" || live.has(topLevel.name));
}
