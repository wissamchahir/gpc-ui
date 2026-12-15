import type { Expression, Statement } from "../../gpc/ast.ts";

export const NO_POSITION = { line: 0, column: 0 };

export const createExpressionStatement = (expression: Expression): Statement => ({
  kind: "expression",
  expression,
  ...NO_POSITION,
});
export const createNumber = (value: number): Expression => ({
  kind: "number",
  value: value | 0,
  ...NO_POSITION,
});
export const createIdentifier = (name: string): Expression => ({
  kind: "identifier",
  name,
  ...NO_POSITION,
});
export const isNumber = (expression: Expression): expression is Expression & { kind: "number" } =>
  expression.kind === "number";
export function createBlock(statements: Statement[]): Statement {
  const [only] = statements;
  return statements.length === 1 && only
    ? only
    : { kind: "block", body: statements, ...NO_POSITION };
}

export const createBinary = (
  operator: string,
  left: Expression,
  right: Expression,
): Expression => ({
  kind: "binary",
  operator,
  left,
  right,
  ...NO_POSITION,
});
