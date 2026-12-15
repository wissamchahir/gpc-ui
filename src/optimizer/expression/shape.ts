import type { Expression } from "../../gpc/ast.ts";

const IGNORED_KEYS: ReadonlySet<string> = new Set([
  "line",
  "column",
  "reference",
  "isParenthesized",
]);

export const dropPositions = (key: string, value: unknown) =>
  IGNORED_KEYS.has(key) ? undefined : value;

export function getShape(expression: Expression): string;
export function getShape(expression: Expression | undefined): string | undefined;
export function getShape(expression: Expression | undefined): string | undefined {
  return JSON.stringify(expression, dropPositions);
}

export const isSameExpression = (left: Expression, right: Expression) =>
  getShape(left) === getShape(right);
