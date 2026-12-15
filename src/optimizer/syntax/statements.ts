import { listStatements } from "../../gpc/traverse.ts";
import type { Expression, Statement } from "../../gpc/ast.ts";

type ScalarAssignmentExpression = Expression & {
  kind: "assign";
  operator: "=";
  target: Expression & { kind: "identifier" };
};

type ScalarAssignment = Statement & { kind: "expression"; expression: ScalarAssignmentExpression };

export function isScalarAssignmentExpression(
  expression: Expression,
): expression is ScalarAssignmentExpression {
  return (
    expression.kind === "assign" &&
    expression.operator === "=" &&
    expression.target.kind === "identifier"
  );
}

export function isScalarAssignment(statement: Statement): statement is ScalarAssignment {
  return statement.kind === "expression" && isScalarAssignmentExpression(statement.expression);
}

export function getNestedLists(statement: Statement): Statement[][] {
  switch (statement.kind) {
    case "block":
      return [statement.body];
    case "if":
      return [listStatements(statement.then), listStatements(statement.otherwise)];
    case "while":
    case "do":
    case "for":
      return [listStatements(statement.body)];
    case "switch":
      return statement.cases.map((switchCase) => switchCase.body);
    case "break":
    case "continue":
    case "return":
    case "expression":
    case "declaration":
    case "empty":
      return [];
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}
