import { collectCallSites, getSignature } from "../../calls/sites.ts";
import { collectDeclaredNames } from "../../../gpc/declared-names.ts";
import { COLLISION_SUFFIX, mapTopLevels } from "../../syntax/user-top-levels.ts";
import { mapExpressionTree, mapStatement } from "../../../gpc/traverse.ts";
import { isNumber } from "../../syntax/create-nodes.ts";
import {
  countParameterUses,
  isSelfCalling,
  requireArgument,
  substituteParameters,
} from "../../calls/arguments.ts";
import { findReachableFunctions } from "../../calls/reachability.ts";
import type { Facts } from "../../analysis/facts.ts";
import { isCloneAllowed } from "../../pipeline/options.ts";
import type { CloneChoice, PassReport } from "../../pipeline/options.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

export function specializeFunctions(
  topLevels: TopLevel[],
  facts: Pick<Facts, "functions" | "pinned">,
  allowed: CloneChoice,
  report?: PassReport,
): TopLevel[] {
  const live = findReachableFunctions(topLevels, facts);
  const sites = collectCallSites(topLevels, facts, live);
  const taken = collectDeclaredNames(topLevels);
  const clones = new Map<string, Map<string, { name: string; argumentList: Expression[] }>>();
  for (const [name, callee] of facts.functions) {
    const calls = sites.get(name);
    if (
      !calls ||
      calls.length < 2 ||
      !live.has(name) ||
      callee.parameters.length === 0 ||
      facts.pinned.has(name)
    )
      continue;
    if (!isCloneAllowed(allowed, name)) continue;
    if (
      isSelfCalling(callee.body, name) ||
      callee.parameters.some(
        (parameter) => countParameterUses(callee.body, parameter.name).writes > 0,
      )
    )
      continue;
    const signatures = new Set(calls.map((callArguments) => getSignature(callArguments)));
    if (signatures.size < 2) continue;
    const group = new Map<string, { name: string; argumentList: Expression[] }>();
    for (const argumentList of calls) {
      const signature = getSignature(argumentList);
      if (!argumentList.some(isNumber) || group.has(signature)) continue;
      let fresh = `${name}_${group.size + 1}`;
      while (taken.has(fresh)) fresh += COLLISION_SUFFIX;
      taken.add(fresh);
      group.set(signature, { name: fresh, argumentList });
    }
    if (group.size) {
      clones.set(name, group);
      report?.cloned?.add(name);
    }
  }
  if (!clones.size) return topLevels;
  const redirectCall = (expression: Expression): Expression => {
    if (expression.kind !== "call") return expression;
    const group = clones.get(expression.name);
    const clone = group?.get(getSignature(expression.argumentList));
    if (!clone) return expression;
    return {
      ...expression,
      name: clone.name,
      argumentList: expression.argumentList.filter((argument) => !isNumber(argument)),
    };
  };
  const output: TopLevel[] = [];
  for (const topLevel of mapTopLevels(topLevels, (expression) =>
    mapExpressionTree(expression, redirectCall),
  )) {
    output.push(topLevel);
    if (topLevel.kind !== "function") continue;
    for (const clone of clones.get(topLevel.name)?.values() ?? []) {
      const fixedArguments = new Map<string, Expression>();
      topLevel.parameters.forEach((parameter, index) => {
        const argument = requireArgument(clone.argumentList[index]);
        if (isNumber(argument)) fixedArguments.set(parameter.name, argument);
      });
      output.push({
        ...topLevel,
        name: clone.name,
        parameters: topLevel.parameters.filter(
          (_, index) => !isNumber(requireArgument(clone.argumentList[index])),
        ),
        body: topLevel.body.map((statement) =>
          mapStatement(statement, {
            mapExpression: (expression) =>
              redirectCall(substituteParameters(expression, fixedArguments)),
          }),
        ),
      });
    }
  }
  return output;
}
