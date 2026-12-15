import { BINARY_LEVELS, UNARY_OPERATORS } from "../../src/gpc/operators.ts";

export const PREFIX_OPERATORS: readonly string[] = [...UNARY_OPERATORS, "++", "--"];

export const findPrecedence = (operator: string): number | undefined => {
  const precedence = BINARY_LEVELS.findIndex((level) => level.includes(operator));
  return precedence < 0 ? undefined : precedence;
};
