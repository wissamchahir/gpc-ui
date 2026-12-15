import { forEachExpression, mapExpressionTree } from "../../gpc/traverse.ts";
import { hasCallMatching, visitExpression } from "../analysis/visit-expression.ts";
import type { Expression, Statement } from "../../gpc/ast.ts";

export function countParameterUses(
  body: Statement[],
  parameterName: string,
): { reads: number; writes: number } {
  let reads = 0,
    writes = 0;
  forEachExpression(body, (expression) =>
    visitExpression(expression, {
      read: (name) => {
        if (name === parameterName) reads++;
      },
      write: (name) => {
        if (name === parameterName) writes++;
      },
    }),
  );
  return { reads, writes };
}

export function substituteParameters(
  expression: Expression,
  replacements: Map<string, Expression>,
): Expression {
  return mapExpressionTree(expression, (node) =>
    node.kind === "identifier" ? (replacements.get(node.name) ?? node) : node,
  );
}

export function requireArgument(argument: Expression | undefined): Expression {
  if (!argument) throw new Error("A call has fewer arguments than its function's parameters");
  return argument;
}

export function isSelfCalling(body: Statement[], name: string): boolean {
  let isFound = false;
  forEachExpression(body, (expression) => {
    if (hasCallMatching(expression, (callee) => callee === name)) isFound = true;
  });
  return isFound;
}
