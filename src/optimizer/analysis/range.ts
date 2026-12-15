import { evaluateConstant } from "../folding/constants.ts";
import { isSameExpression } from "../expression/shape.ts";
import type { Facts, ValueRange } from "./facts.ts";
import { MAXIMUM_BUILTIN, MINIMUM_BUILTIN } from "./builtins.ts";
import { RANGE_OPERATORS } from "../expression/operators.ts";
import type { Expression } from "../../gpc/ast.ts";

const UNBOUNDED_RANGE: Readonly<ValueRange> = [-Infinity, Infinity];

type RangeFacts = Pick<Facts, "arrays" | "arraySizes" | "functions" | "scalars"> &
  Partial<Pick<Facts, "ranges">>;

type ChildRange = (child: Expression) => ValueRange | undefined;

const findExtremes = (corners: number[]): ValueRange => [
  Math.min(...corners),
  Math.max(...corners),
];

function computeBinaryRange(
  expression: Extract<Expression, { kind: "binary" }>,
  computeChildRange: ChildRange,
): ValueRange | undefined {
  const left = computeChildRange(expression.left);
  const right = computeChildRange(expression.right);
  if (!left || !right || ![...left, ...right].every(Number.isFinite)) return undefined;
  if (expression.operator === "+") return [left[0] + right[0], left[1] + right[1]];
  if (expression.operator === "-") return [left[0] - right[1], left[1] - right[0]];
  if (expression.operator === "*")
    return findExtremes([
      left[0] * right[0],
      left[0] * right[1],
      left[1] * right[0],
      left[1] * right[1],
    ]);
  if (right[0] > 0)
    return findExtremes(
      [left[0] / right[0], left[0] / right[1], left[1] / right[0], left[1] / right[1]].map(
        Math.trunc,
      ),
    );
  return undefined;
}

function computeConditionalRange(
  expression: Extract<Expression, { kind: "conditional" }>,
  facts: RangeFacts,
  computeChildRange: ChildRange,
): ValueRange | undefined {
  const floor = evaluateConstant(expression.whenFalse, facts);
  if (
    floor !== undefined &&
    expression.condition.kind === "binary" &&
    (expression.condition.operator === ">" || expression.condition.operator === ">=") &&
    evaluateConstant(expression.condition.right, facts) === floor &&
    isSameExpression(expression.condition.left, expression.whenTrue)
  ) {
    const above = computeChildRange(expression.whenTrue);
    return above ? [Math.max(above[0], floor), Math.max(above[1], floor)] : [floor, Infinity];
  }
  const consequent = computeChildRange(expression.whenTrue);
  const alternative = computeChildRange(expression.whenFalse);
  if (consequent && alternative)
    return [Math.min(consequent[0], alternative[0]), Math.max(consequent[1], alternative[1])];
  return undefined;
}

function computeExtremeCallRange(
  expression: Extract<Expression, { kind: "call" }>,
  computeChildRange: ChildRange,
): ValueRange | undefined {
  const [first, second] = expression.argumentList;
  if (!first || !second) return undefined;
  const left = computeChildRange(first) ?? UNBOUNDED_RANGE;
  const right = computeChildRange(second) ?? UNBOUNDED_RANGE;
  return expression.name === MAXIMUM_BUILTIN
    ? [Math.max(left[0], right[0]), Math.max(left[1], right[1])]
    : [Math.min(left[0], right[0]), Math.min(left[1], right[1])];
}

export function computeRange(
  expression: Expression,
  facts: RangeFacts,
  lookupRange?: (expression: Expression) => ValueRange | undefined,
): ValueRange | undefined {
  const value = evaluateConstant(expression, facts);
  if (value !== undefined) return [value, value];
  const ownRange = lookupRange?.(expression);
  if (ownRange) return ownRange;
  if (expression.kind === "identifier") return facts.ranges?.get(expression.name);
  const computeChildRange = (child: Expression) => computeRange(child, facts, lookupRange);
  if (expression.kind === "unary" && expression.operator === "!") return [0, 1];
  if (expression.kind === "binary" && RANGE_OPERATORS.has(expression.operator)) {
    const range = computeBinaryRange(expression, computeChildRange);
    if (range) return range;
  }
  if (expression.kind === "index" && expression.index.length === 1) {
    const values = facts.arrays.get(expression.name)?.values;
    if (values && values.length) return findExtremes(values);
  }
  if (expression.kind === "conditional") {
    const range = computeConditionalRange(expression, facts, computeChildRange);
    if (range) return range;
  }
  if (
    expression.kind === "call" &&
    (expression.name === MAXIMUM_BUILTIN || expression.name === MINIMUM_BUILTIN) &&
    expression.argumentList.length === 2 &&
    !facts.functions.has(expression.name)
  )
    return computeExtremeCallRange(expression, computeChildRange);
  return undefined;
}
