import { foldExpression } from "./fold.ts";
import { mapExpressionTree } from "../../gpc/traverse.ts";
import { evaluateConstant } from "./constants.ts";
import { createNumber } from "../syntax/create-nodes.ts";
import type { FoldingFacts } from "../analysis/facts.ts";
import type { Expression } from "../../gpc/ast.ts";

const MAXIMUM_CALL_DEPTH = 12;

export const INITIAL_CALL_DEPTH = 0;

function bindExpression(
  expression: Expression,
  bound: Map<string, number>,
  environment: Map<string, number>,
  facts: FoldingFacts,
  callDepth: number,
): Expression | undefined {
  let hasFailed = false;
  const body = mapExpressionTree(expression, (node) => {
    const value = node.kind === "identifier" ? bound.get(node.name) : undefined;
    if (value !== undefined) return createNumber(value);
    if (node.kind === "call" && facts.functions.has(node.name)) {
      const result = evaluatePureCall(
        node.name,
        node.argumentList.map((argument) => foldExpression(argument, facts)),
        environment,
        facts,
        callDepth,
      );
      if (result === undefined) hasFailed = true;
      return result === undefined ? node : createNumber(result);
    }
    return node;
  });
  return hasFailed ? undefined : body;
}

export function evaluatePureCall(
  name: string,
  argumentList: Expression[],
  environment: Map<string, number>,
  facts: FoldingFacts,
  depth: number,
): number | undefined {
  const callee = facts.functions.get(name);
  const only = callee?.body[0];
  if (
    !callee ||
    depth > MAXIMUM_CALL_DEPTH ||
    !facts.pureFunctions.has(name) ||
    callee.body.length !== 1 ||
    only?.kind !== "return" ||
    !only.value
  )
    return undefined;
  const known = new Map(environment);
  for (const [index, parameter] of callee.parameters.entries()) {
    const argument = argumentList[index];
    const value = argument ? evaluateConstant(argument, facts) : undefined;
    if (value === undefined) return undefined;
    known.set(parameter.name, value);
  }
  const body = bindExpression(only.value, known, environment, facts, depth + 1);
  return body && evaluateConstant(foldExpression(body, facts), facts);
}

export function evaluateWithEnvironment(
  expression: Expression,
  environment: Map<string, number>,
  facts: FoldingFacts,
): number | undefined {
  const body = bindExpression(expression, environment, environment, facts, INITIAL_CALL_DEPTH);
  return body && evaluateConstant(foldExpression(body, facts), facts);
}
