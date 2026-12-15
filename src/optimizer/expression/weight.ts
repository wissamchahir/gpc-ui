import { mapExpressionTree } from "../../gpc/traverse.ts";
import type { Expression } from "../../gpc/ast.ts";

const NUMBER_WEIGHT = 2;

const IDENTIFIER_WEIGHT = 3;

const INDEX_WEIGHT = 4;

const CALL_WEIGHT = 5;

const DEFAULT_WEIGHT = 1;

export function weighExpression(expression: Expression): number {
  let weight = 0;
  mapExpressionTree(expression, (node) => {
    weight +=
      node.kind === "number"
        ? NUMBER_WEIGHT
        : node.kind === "identifier"
          ? IDENTIFIER_WEIGHT
          : node.kind === "index"
            ? INDEX_WEIGHT
            : node.kind === "call"
              ? CALL_WEIGHT
              : DEFAULT_WEIGHT;
    return node;
  });
  return weight;
}
