import { collectCallSites } from "../../calls/sites.ts";
import { mapTopLevels } from "../../syntax/user-top-levels.ts";
import { isPure } from "../../analysis/purity.ts";
import { mapExpressionTree, mapStatement } from "../../../gpc/traverse.ts";
import { evaluateConstant } from "../../folding/constants.ts";
import { createNumber } from "../../syntax/create-nodes.ts";
import {
  countParameterUses,
  requireArgument,
  substituteParameters,
} from "../../calls/arguments.ts";
import { findReachableFunctions } from "../../calls/reachability.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

type RequiredFacts = Pick<
  Facts,
  "arraySizes" | "arrays" | "functions" | "pinned" | "pureFunctions" | "scalars"
>;

function findSharedConstant(
  argumentsAtParameter: readonly (Expression | undefined)[],
  facts: RequiredFacts,
): number | undefined {
  const constants: number[] = [];
  for (const argument of argumentsAtParameter) {
    const constant = evaluateConstant(requireArgument(argument), facts);
    if (constant === undefined) return undefined;
    constants.push(constant);
  }
  const [first] = constants;
  return new Set(constants).size === 1 ? first : undefined;
}

export function propagateAcrossCalls(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  const live = findReachableFunctions(topLevels, facts);
  const sites = collectCallSites(topLevels, facts, live);
  const droppedParameters = new Map<string, { index: number; value: Expression | null }[]>();
  for (const [name, callee] of facts.functions) {
    const calls = sites.get(name);
    if (!calls || !live.has(name) || callee.parameters.length === 0 || facts.pinned.has(name))
      continue;
    callee.parameters.forEach((parameter, index) => {
      const { reads, writes } = countParameterUses(callee.body, parameter.name);
      if (writes) return;
      const argumentsAtParameter = calls.map((callArguments) => callArguments[index]);
      if (
        reads === 0 &&
        argumentsAtParameter.every((argument) => isPure(requireArgument(argument), facts))
      ) {
        droppedParameters.set(name, [
          ...(droppedParameters.get(name) ?? []),
          { index, value: null },
        ]);
        return;
      }
      const constant = findSharedConstant(argumentsAtParameter, facts);
      if (constant !== undefined)
        droppedParameters.set(name, [
          ...(droppedParameters.get(name) ?? []),
          { index, value: createNumber(constant) },
        ]);
    });
  }
  const isDroppedAt = (name: string, index: number) =>
    droppedParameters.get(name)?.some((entry) => entry.index === index) ?? false;
  const removeDroppedArguments = (expression: Expression): Expression =>
    expression.kind === "call" && droppedParameters.has(expression.name)
      ? {
          ...expression,
          argumentList: expression.argumentList.filter(
            (_, index) => !isDroppedAt(expression.name, index),
          ),
        }
      : expression;
  const withoutDroppedArguments = mapTopLevels(topLevels, (expression) =>
    mapExpressionTree(expression, removeDroppedArguments),
  );
  return withoutDroppedArguments.map((topLevel): TopLevel => {
    if (topLevel.kind !== "function") return topLevel;
    const dropped = droppedParameters.get(topLevel.name);
    if (!dropped) return topLevel;
    const replacements = new Map<string, Expression>();
    for (const entry of dropped) {
      if (!entry.value) continue;
      const parameter = topLevel.parameters[entry.index];
      if (!parameter) throw new Error(`${topLevel.name} has no parameter ${entry.index}`);
      replacements.set(parameter.name, entry.value);
    }
    const body = topLevel.body.map((statement) =>
      mapStatement(statement, {
        mapExpression: (expression) => substituteParameters(expression, replacements),
      }),
    );
    return {
      ...topLevel,
      parameters: topLevel.parameters.filter((_, index) => !isDroppedAt(topLevel.name, index)),
      body,
    };
  });
}
