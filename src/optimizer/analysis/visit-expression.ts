import { LVALUE_BUILTINS, PURE_BUILTINS, MACHINE_READS } from "./builtins.ts";
import type { Expression } from "../../gpc/ast.ts";
import { mapExpressionTree } from "../../gpc/traverse.ts";

interface ExpressionVisitor {
  read?(name: string): void;
  write?(name: string, value: Expression | null, isElement: boolean): void;
  call?(name: string): void;
}

export function visitExpression(expression: Expression, visitor: ExpressionVisitor): void {
  const visitChild = (child: Expression) => visitExpression(child, visitor);
  switch (expression.kind) {
    case "identifier":
      visitor.read?.(expression.name);
      break;
    case "index":
      visitor.read?.(expression.name);
      expression.index.forEach(visitChild);
      break;
    case "assign": {
      const { target } = expression;
      if (target.kind === "index") target.index.forEach(visitChild);
      visitChild(expression.value);
      if (target.kind === "identifier" || target.kind === "index") {
        visitor.write?.(
          target.name,
          expression.operator === "=" && target.kind === "identifier" ? expression.value : null,
          target.kind === "index",
        );
        if (expression.operator !== "=") visitor.read?.(target.name);
      }
      break;
    }
    case "update": {
      const { target } = expression;
      if (target.kind === "index") target.index.forEach(visitChild);
      if (target.kind === "identifier" || target.kind === "index") {
        visitor.write?.(target.name, null, target.kind === "index");
        visitor.read?.(target.name);
      }
      break;
    }
    case "call":
      visitor.call?.(expression.name);
      expression.argumentList.forEach((argument, position) => {
        visitChild(argument);
        if (
          position === 0 &&
          LVALUE_BUILTINS.has(expression.name) &&
          argument.kind === "identifier"
        )
          visitor.write?.(argument.name, null, false);
      });
      break;
    case "unary":
      visitChild(expression.expression);
      break;
    case "binary":
      visitChild(expression.left);
      visitChild(expression.right);
      break;
    case "conditional":
      visitChild(expression.condition);
      visitChild(expression.whenTrue);
      visitChild(expression.whenFalse);
      break;
    case "address":
      visitChild(expression.operand);
      break;
    case "sizeof":
      if (typeof expression.operand !== "string") visitChild(expression.operand);
      break;
    case "number":
    case "string":
      break;
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

export const hasEffectCall = (expression: Expression): boolean =>
  hasCallMatching(expression, (name) => !PURE_BUILTINS.has(name));

export const hasMachineRead = (expression: Expression): boolean =>
  hasCallMatching(expression, (name) => MACHINE_READS.has(name));

export const countNodes = (expression: Expression): number => {
  let count = 0;
  mapExpressionTree(expression, (node) => {
    count++;
    return node;
  });
  return count;
};

export function hasCallMatching(
  expression: Expression,
  isMatch: (name: string) => boolean,
): boolean {
  let isFound = false;
  visitExpression(expression, {
    call: (name) => {
      if (isMatch(name)) isFound = true;
    },
  });
  return isFound;
}

export function hasRead(expression: Expression, name: string): boolean {
  let isFound = false;
  visitExpression(expression, {
    read: (readName) => {
      if (readName === name) isFound = true;
    },
  });
  return isFound;
}
