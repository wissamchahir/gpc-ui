import { clampInteger } from "../../gpc/integer/arithmetic.ts";
import type { Facts } from "../analysis/facts.ts";
import type { Expression } from "../../gpc/ast.ts";
import { findConstantValue } from "../../simulator/device/constants.ts";

export function evaluateConstant(
  expression: Expression,
  facts: Pick<Facts, "arraySizes" | "arrays" | "scalars">,
): number | undefined {
  if (expression.kind === "number") return expression.value;
  if (
    expression.kind === "identifier" &&
    !facts.scalars.has(expression.name) &&
    !facts.arraySizes.has(expression.name) &&
    !facts.arrays.has(expression.name)
  )
    return findConstantValue(expression.name);
  return undefined;
}

export const evaluateBuiltin = (name: string, values: readonly number[]): number | undefined => {
  const [first, second, third] = values;
  if (first === undefined) return undefined;
  if (values.length === 1) return name === "abs" ? Math.abs(first) | 0 : undefined;
  if (second === undefined) return undefined;
  if (values.length === 2) {
    if (name === "min") return Math.min(first, second);
    if (name === "max") return Math.max(first, second);
    return undefined;
  }
  if (values.length === 3 && third !== undefined && name === "clamp")
    return clampInteger(first, second, third);
  return undefined;
};
export const getKnownValues = (values: readonly (number | undefined)[]): number[] | undefined => {
  const known = values.filter((value) => value !== undefined);
  return known.length === values.length ? known : undefined;
};
