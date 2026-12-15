export const INVERSE_OPERATORS: ReadonlyMap<string, string> = new Map([
  ["==", "!="],
  ["!=", "=="],
  ["<", ">="],
  [">=", "<"],
  [">", "<="],
  ["<=", ">"],
]);
export const RELATIONAL_OPERATORS: ReadonlySet<string> = new Set([
  "==",
  "!=",
  "<",
  "<=",
  ">",
  ">=",
]);
export const ORDERING_OPERATORS: ReadonlySet<string> = new Set(["<", "<=", ">", ">="]);
export const ARITHMETIC_OPERATORS: ReadonlySet<string> = new Set(["+", "-", "*", "/", "%"]);
export const RANGE_OPERATORS: ReadonlySet<string> = new Set(["+", "-", "*", "/"]);

export const isEqualityOperator = (operator: string): boolean =>
  operator === "==" || operator === "!=";

export const isAdditiveOperator = (operator: string): boolean =>
  operator === "+" || operator === "-";
