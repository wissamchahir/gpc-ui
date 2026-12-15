import { PURE_BUILTINS } from "./builtins.ts";
import type { Facts } from "./facts.ts";
import type { Expression } from "../../gpc/ast.ts";

type RequiredFacts = Pick<Facts, "functions" | "pureFunctions">;

type CallExpression = Extract<Expression, { kind: "call" }>;
type AddressExpression = Extract<Expression, { kind: "address" }>;
type Check = (expression: Expression) => boolean;

interface Policy {
  isCallAllowed(call: CallExpression, check: Check, facts: RequiredFacts): boolean;
  isAddressAllowed(address: AddressExpression, check: Check): boolean;
}

export const isPureCallee = (name: string, facts: RequiredFacts): boolean =>
  facts.functions.has(name) ? facts.pureFunctions.has(name) : PURE_BUILTINS.has(name);

const PURE_POLICY: Policy = {
  isCallAllowed: (call, check, facts) =>
    !facts.functions.has(call.name) &&
    PURE_BUILTINS.has(call.name) &&
    call.argumentList.every(check),
  isAddressAllowed: (address, check) => check(address.operand),
};

const QUIET_POLICY: Policy = {
  isCallAllowed: (call, check, facts) =>
    isPureCallee(call.name, facts) && call.argumentList.every(check),
  isAddressAllowed: () => false,
};

function isAllowed(expression: Expression, facts: RequiredFacts, policy: Policy): boolean {
  const check: Check = (child) => isAllowed(child, facts, policy);
  switch (expression.kind) {
    case "number":
    case "string":
    case "identifier":
    case "sizeof":
      return true;
    case "index":
      return expression.index.every(check);
    case "unary":
      return check(expression.expression);
    case "binary":
      return check(expression.left) && check(expression.right);
    case "conditional":
      return (
        check(expression.condition) && check(expression.whenTrue) && check(expression.whenFalse)
      );
    case "call":
      return policy.isCallAllowed(expression, check, facts);
    case "address":
      return policy.isAddressAllowed(expression, check);
    case "update":
    case "assign":
      return false;
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

export const isPure = (expression: Expression, facts: RequiredFacts): boolean =>
  isAllowed(expression, facts, PURE_POLICY);

export const isQuiet = (expression: Expression, facts: RequiredFacts): boolean =>
  isAllowed(expression, facts, QUIET_POLICY);

export function isEffectFree(expression: Expression, facts: RequiredFacts): boolean {
  if (expression.kind === "call")
    return (
      isPureCallee(expression.name, facts) &&
      expression.argumentList.every((argument) => isEffectFree(argument, facts))
    );
  if (expression.kind === "binary")
    return isEffectFree(expression.left, facts) && isEffectFree(expression.right, facts);
  if (expression.kind === "unary") return isEffectFree(expression.expression, facts);
  return isPure(expression, facts);
}
