import { foldBinaryOperation, foldUnaryOperation } from "../../gpc/integer/arithmetic.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";
import { MAXIMUM_BUILTIN, MINIMUM_BUILTIN, PURE_BUILTINS } from "../analysis/builtins.ts";
import { evaluateConstant, getKnownValues, evaluateBuiltin } from "./constants.ts";
import { isSameExpression } from "../expression/shape.ts";
import type { FoldingFacts } from "../analysis/facts.ts";
import { combineLinear } from "./combine-linear.ts";
import {
  isNumber,
  createNumber,
  createIdentifier,
  createBinary,
  NO_POSITION,
} from "../syntax/create-nodes.ts";
import {
  RELATIONAL_OPERATORS,
  INVERSE_OPERATORS,
  ARITHMETIC_OPERATORS,
  ORDERING_OPERATORS,
  isAdditiveOperator,
  isEqualityOperator,
} from "../expression/operators.ts";
import { isEffectFree, isPure, isQuiet } from "../analysis/purity.ts";
import { computeRange } from "../analysis/range.ts";
import type { Expression } from "../../gpc/ast.ts";
import { mapExpressionTree, mapOuter } from "../../gpc/traverse.ts";
import { countNodes } from "../analysis/visit-expression.ts";

type FoldingInputs = Omit<FoldingFacts, "ranges" | "valueSets"> &
  Partial<Pick<FoldingFacts, "ranges" | "valueSets">>;

const CLEAR_RECTANGLE = [0, 0, OLED_WIDTH, OLED_HEIGHT, 1] as const;
const CLEAR_RECTANGLE_ARGUMENT_COUNT = 6;
const CLEAR_COLOR_POSITION = CLEAR_RECTANGLE_ARGUMENT_COUNT - 1;

function isBoolean(expression: Expression): boolean {
  return (
    (expression.kind === "number" && (expression.value === 0 || expression.value === 1)) ||
    (expression.kind === "unary" && expression.operator === "!") ||
    (expression.kind === "binary" &&
      (RELATIONAL_OPERATORS.has(expression.operator) ||
        expression.operator === "&&" ||
        expression.operator === "||" ||
        expression.operator === "^^"))
  );
}

export type ExpressionUse = "value" | "condition";

const convertToTruthy = (expression: Expression, use: ExpressionUse): Expression =>
  use === "condition" || isBoolean(expression)
    ? expression
    : createBinary("!=", expression, createNumber(0));

export function getSingleIndex(expression: Expression): Expression | undefined {
  if (expression.kind !== "index" || expression.index.length !== 1) return undefined;
  const [index] = expression.index;
  return index;
}

function applySetRule(
  operator: string,
  left: Expression,
  right: Expression,
  leftValue: number | undefined,
  rightValue: number | undefined,
  facts: FoldingInputs,
): number | undefined {
  const pickSet = (candidate: Expression): { set: Set<number> } | undefined => {
    const index = getSingleIndex(candidate);
    return candidate.kind === "index" && index && isPure(index, facts)
      ? facts.arrays.get(candidate.name)
      : undefined;
  };
  const leftSet = rightValue !== undefined ? pickSet(left) : undefined;
  const rightSet = !leftSet && leftValue !== undefined ? pickSet(right) : undefined;
  const results = new Set<number | undefined>();
  if (leftSet && rightValue !== undefined)
    for (const member of leftSet.set)
      results.add(foldBinaryOperation(operator, member, rightValue));
  else if (rightSet && leftValue !== undefined)
    for (const member of rightSet.set)
      results.add(foldBinaryOperation(operator, leftValue, member));
  else return undefined;
  return results.size === 1 ? [...results][0] : undefined;
}

function findOnlyPosition(
  values: readonly number[],
  test: (entry: number) => boolean,
): number | undefined {
  const positions = values.flatMap((entry, position) => (test(entry) ? [position] : []));
  const [only] = positions;
  return positions.length === 1 ? only : undefined;
}

function findLocation(
  expression: Expression,
  value: number,
  facts: FoldingInputs,
): { index: Expression; position: number; isInverted: boolean } | undefined {
  const index = getSingleIndex(expression);
  if (expression.kind !== "index" || !index || !isPure(index, facts)) return undefined;
  const values = facts.arrays.get(expression.name)?.values;
  if (!values || values.length < 2) return undefined;
  const matching = findOnlyPosition(values, (entry) => entry === value);
  if (matching !== undefined) return { index, position: matching, isInverted: false };
  const other = findOnlyPosition(values, (entry) => entry !== value);
  if (other !== undefined) return { index, position: other, isInverted: true };
  return undefined;
}

type Known = { name: string; value: number } | undefined;

function getBranchValues(condition: Expression, facts: FoldingInputs): [Known, Known] {
  const findSole = (name: string, keep: (value: number) => boolean): Known => {
    const values = [...(facts.valueSets?.get(name) ?? [])].filter(keep);
    const [value] = values;
    return facts.valueSets?.has(name) && values.length === 1 && value !== undefined
      ? { name, value }
      : undefined;
  };
  if (condition.kind === "identifier")
    return [
      findSole(condition.name, (value) => value !== 0),
      findSole(condition.name, (value) => value === 0),
    ];
  if (
    condition.kind === "unary" &&
    condition.operator === "!" &&
    condition.expression.kind === "identifier"
  )
    return [
      findSole(condition.expression.name, (value) => value === 0),
      findSole(condition.expression.name, (value) => value !== 0),
    ];
  if (
    condition.kind === "binary" &&
    isEqualityOperator(condition.operator) &&
    condition.left.kind === "identifier" &&
    isNumber(condition.right)
  ) {
    const target = condition.right.value;
    const equal = findSole(condition.left.name, (value) => value === target);
    const different = findSole(condition.left.name, (value) => value !== target);
    return condition.operator === "==" ? [equal, different] : [different, equal];
  }
  return [undefined, undefined];
}

const replaceName = (expression: Expression, known: { name: string; value: number }): Expression =>
  mapExpressionTree(expression, (node) =>
    node.kind === "identifier" && node.name === known.name ? createNumber(known.value) : node,
  );

function getMeaning(expression: Expression, facts: FoldingInputs): Expression {
  if (expression.kind !== "call" || expression.argumentList.length) return expression;
  const called = facts.functions.get(expression.name);
  const only =
    called && !called.parameters.length && called.body.length === 1 ? called.body[0] : undefined;
  return only && only.kind === "return" && only.value ? only.value : expression;
}

type Assumption = "holds" | "fails";

function assumeCondition(
  right: Expression,
  left: Expression,
  assumption: Assumption,
  facts: FoldingInputs,
): Expression {
  if (!isQuiet(left, facts) || !isQuiet(right, facts)) return right;
  const isHolding = assumption === "holds";
  if (isSameExpression(right, left)) return createNumber(isHolding ? 1 : 0);
  const truth = createNumber(isHolding ? 1 : 0);
  const meaning = getMeaning(left, facts);
  const compared =
    meaning.kind === "binary" &&
    isEqualityOperator(meaning.operator) &&
    meaning.left.kind === "identifier" &&
    isNumber(meaning.right)
      ? {
          operator: meaning.operator,
          name: meaning.left.name,
          left: meaning.left,
          right: meaning.right,
        }
      : undefined;
  const isEqualWhenTrue = compared && (compared.operator === "==") === isHolding;
  const isTested = (node: Expression) =>
    isSameExpression(node, left) || isSameExpression(node, meaning);
  const known = mapOuter(right, (node) => {
    if (node.kind === "binary" && (node.operator === "&&" || node.operator === "||")) {
      if (isTested(node.left)) return { ...node, left: truth };
      if (isTested(node.right)) return { ...node, right: truth };
    }
    if (node.kind === "unary" && node.operator === "!" && isTested(node.expression))
      return { ...node, expression: truth };
    if (node.kind === "conditional" && isTested(node.condition))
      return { ...node, condition: truth };
    if (
      compared &&
      node.kind === "binary" &&
      isEqualityOperator(node.operator) &&
      isSameExpression(node.left, compared.left) &&
      isSameExpression(node.right, compared.right)
    )
      return createNumber((node.operator === "==") === isEqualWhenTrue ? 1 : 0);
    return undefined;
  });
  return compared && isEqualWhenTrue
    ? replaceName(known, { name: compared.name, value: compared.right.value })
    : known;
}

function splitOnInnerChoice(
  expression: Expression,
  condition: Expression,
  facts: FoldingInputs,
): Expression | undefined {
  const choices: Expression[] = [];
  mapOuter(condition, (node) => {
    if (
      node.kind === "conditional" &&
      isQuiet(node.condition, facts) &&
      evaluateConstant(node.condition, facts) === undefined
    )
      choices.push(node.condition);
    return undefined;
  });
  const choice = choices[0];
  if (!choice || !isQuiet(expression, facts)) return undefined;
  const whole = expression.kind === "conditional" ? { ...expression, condition } : expression;
  const takeSide = (isTrueSide: boolean) =>
    foldExpression(
      mapOuter(whole, (node) =>
        node.kind === "conditional" && isSameExpression(node.condition, choice)
          ? isTrueSide
            ? node.whenTrue
            : node.whenFalse
          : undefined,
      ),
      facts,
    );
  const trueSide = takeSide(true);
  const falseSide = takeSide(false);
  return isNumber(trueSide) && isNumber(falseSide)
    ? foldExpression(
        {
          kind: "conditional",
          condition: choice,
          whenTrue: trueSide,
          whenFalse: falseSide,
          ...NO_POSITION,
        },
        facts,
      )
    : undefined;
}

const isClearRectangle = (argumentList: readonly Expression[], facts: FoldingInputs): boolean =>
  argumentList.length === CLEAR_RECTANGLE_ARGUMENT_COUNT &&
  argumentList
    .slice(0, CLEAR_RECTANGLE.length)
    .every((argument, index) => evaluateConstant(argument, facts) === CLEAR_RECTANGLE[index]);

type ExpressionOf<Kind extends Expression["kind"]> = Extract<Expression, { kind: Kind }>;

interface BinaryContext {
  expression: ExpressionOf<"binary">;
  left: Expression;
  right: Expression;
  leftValue: number | undefined;
  rightValue: number | undefined;
  unchanged: Expression;
  facts: FoldingInputs;
  use: ExpressionUse;
}

export function foldExpression(
  expression: Expression,
  facts: FoldingInputs,
  use: ExpressionUse = "value",
): Expression {
  switch (expression.kind) {
    case "number":
    case "string":
    case "sizeof":
      return expression;
    case "identifier":
      return foldIdentifier(expression, facts);
    case "index":
      return foldIndex(expression, facts, use);
    case "unary":
      return foldUnary(expression, facts, use);
    case "binary":
      return foldBinary(expression, facts, use);
    case "conditional":
      return foldConditional(expression, facts, use);
    case "assign":
      return foldAssign(expression, facts);
    case "update":
      return { ...expression, target: foldTarget(expression.target, facts) };
    case "call":
      return foldCall(expression, facts);
    case "address":
      return { ...expression, operand: foldExpression(expression.operand, facts) };
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

function foldIdentifier(expression: ExpressionOf<"identifier">, facts: FoldingInputs): Expression {
  const value = facts.defines.get(expression.name) ?? facts.constantVariables.get(expression.name);
  return value === undefined ? expression : createNumber(value);
}

function foldTarget(target: Expression, facts: FoldingInputs): Expression {
  return target.kind === "index"
    ? { ...target, index: target.index.map((index) => foldExpression(index, facts)) }
    : target;
}

function foldConditionIndex(
  expression: ExpressionOf<"index">,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression | undefined {
  if (applySetRule("!=", expression, createNumber(0), undefined, 0, facts) === 1)
    return createNumber(1);
  const zero = findLocation(expression, 0, facts);
  if (!zero) return undefined;
  return foldExpression(
    createBinary(zero.isInverted ? "==" : "!=", zero.index, createNumber(zero.position)),
    facts,
    use,
  );
}

function foldSingleIndex(
  expression: ExpressionOf<"index">,
  onlyIndex: Expression,
  facts: FoldingInputs,
): Expression | undefined {
  const array = facts.arrays.get(expression.name);
  const entry =
    isNumber(onlyIndex) && onlyIndex.value >= 0 ? array?.values[onlyIndex.value] : undefined;
  if (entry !== undefined) return createNumber(entry);
  if (array && array.values.length > 1 && isPure(onlyIndex, facts)) {
    const [offset] = array.values;
    if (
      offset !== undefined &&
      array.values.every((value, position) => value === position + offset)
    )
      return offset === 0
        ? onlyIndex
        : foldExpression(
            createBinary(offset > 0 ? "+" : "-", onlyIndex, createNumber(Math.abs(offset))),
            facts,
          );
  }
  if (array && array.set.size === 1 && isPure(onlyIndex, facts)) {
    const [sole] = array.values;
    if (sole !== undefined) return createNumber(sole);
  }
  if (facts.singleStrings.has(expression.name) && isPure(onlyIndex, facts))
    return createIdentifier(expression.name);
  return undefined;
}

function foldIndex(
  expression: ExpressionOf<"index">,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression {
  if (use === "condition") {
    const folded = foldConditionIndex(expression, facts, use);
    if (folded) return folded;
  }
  const indices = expression.index.map((index) => foldExpression(index, facts));
  const [onlyIndex] = indices;
  if (indices.length === 1 && onlyIndex) {
    const folded = foldSingleIndex(expression, onlyIndex, facts);
    if (folded) return folded;
  }
  return { ...expression, index: indices };
}

function foldUnary(
  expression: ExpressionOf<"unary">,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression {
  const operand = foldExpression(
    expression.expression,
    facts,
    expression.operator === "!" ? "condition" : "value",
  );
  const value = evaluateConstant(operand, facts);
  if (value !== undefined) return createNumber(foldUnaryOperation(expression.operator, value));
  if (expression.operator === "+") return operand;
  if (
    expression.operator === "!" &&
    use === "condition" &&
    operand.kind === "unary" &&
    operand.operator === "!"
  )
    return operand.expression;
  if (expression.operator === "!" && operand.kind === "binary") {
    const inverse = INVERSE_OPERATORS.get(operand.operator);
    if (inverse) return { ...operand, operator: inverse };
  }
  return { ...expression, expression: operand };
}

function foldBinary(
  expression: ExpressionOf<"binary">,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression {
  const isShortCircuit = expression.operator === "&&" || expression.operator === "||";
  const left = foldExpression(expression.left, facts, isShortCircuit ? "condition" : "value");
  const right = foldExpression(
    isShortCircuit
      ? assumeCondition(
          expression.right,
          left,
          expression.operator === "&&" ? "holds" : "fails",
          facts,
        )
      : expression.right,
    facts,
    isShortCircuit ? "condition" : "value",
  );
  const leftValue = evaluateConstant(left, facts);
  const rightValue = evaluateConstant(right, facts);
  if (leftValue !== undefined && rightValue !== undefined) {
    const value = foldBinaryOperation(expression.operator, leftValue, rightValue);
    if (value !== undefined) return createNumber(value);
  }
  const context: BinaryContext = {
    expression,
    left,
    right,
    leftValue,
    rightValue,
    unchanged: { ...expression, left, right },
    facts,
    use,
  };
  return (
    foldLogical(context) ??
    foldRelational(context) ??
    foldAdditive(context) ??
    foldInnerChoice(context) ??
    foldIdentity(context) ??
    foldBooleanXor(context) ??
    context.unchanged
  );
}

function foldLogical(context: BinaryContext): Expression | undefined {
  const { expression, left, right, leftValue, rightValue, unchanged, facts, use } = context;
  if (expression.operator === "&&") {
    if (leftValue !== undefined)
      return leftValue === 0 ? createNumber(0) : convertToTruthy(right, use);
    if (rightValue !== undefined)
      return rightValue !== 0
        ? convertToTruthy(left, use)
        : isPure(left, facts)
          ? createNumber(0)
          : unchanged;
  }
  if (expression.operator === "||") {
    if (leftValue !== undefined)
      return leftValue !== 0 ? createNumber(1) : convertToTruthy(right, use);
    if (rightValue !== undefined)
      return rightValue === 0
        ? convertToTruthy(left, use)
        : isPure(left, facts)
          ? createNumber(1)
          : unchanged;
  }
  return undefined;
}

function foldRelational(context: BinaryContext): Expression | undefined {
  if (!RELATIONAL_OPERATORS.has(context.expression.operator)) return undefined;
  return (
    foldSameOperands(context) ??
    foldFromFacts(context) ??
    foldRelationalOffset(context) ??
    foldAgainstZero(context)
  );
}

function foldSameOperands(context: BinaryContext): Expression | undefined {
  const { expression, left, right, facts } = context;
  if (!isQuiet(left, facts) || !isSameExpression(left, right)) return undefined;
  return createNumber(
    expression.operator === "==" || expression.operator === "<=" || expression.operator === ">="
      ? 1
      : 0,
  );
}

function foldFromFacts(context: BinaryContext): Expression | undefined {
  const { expression, left, right, leftValue, rightValue, facts, use } = context;
  const value =
    applySetRule(expression.operator, left, right, leftValue, rightValue, facts) ??
    applySetRule(
      expression.operator,
      expression.left,
      expression.right,
      leftValue,
      rightValue,
      facts,
    );
  if (value !== undefined) return createNumber(value);
  const held = left.kind === "identifier" ? facts.valueSets?.get(left.name) : undefined;
  if (
    held &&
    rightValue !== undefined &&
    isEqualityOperator(expression.operator) &&
    !held.has(rightValue)
  )
    return createNumber(expression.operator === "!=" ? 1 : 0);
  if (
    use === "condition" &&
    held &&
    rightValue !== undefined &&
    rightValue !== 0 &&
    isEqualityOperator(expression.operator) &&
    [...held].every((member) => member === 0 || member === rightValue)
  )
    return expression.operator === "==" ? left : negateExpression(left, facts, use);
  const located =
    isEqualityOperator(expression.operator) && rightValue !== undefined
      ? findLocation(left, rightValue, facts)
      : undefined;
  if (!located) return undefined;
  const operator = located.isInverted
    ? expression.operator === "=="
      ? "!="
      : "=="
    : expression.operator;
  return createBinary(operator, located.index, createNumber(located.position));
}

function foldRelationalOffset(context: BinaryContext): Expression | undefined {
  const { expression, left, rightValue, facts, use } = context;
  if (rightValue === undefined || left.kind !== "binary") return undefined;
  if (left.operator === "+" && isNumber(left.left) && !isNumber(left.right))
    return foldExpression(
      { ...expression, left: { ...left, left: left.right, right: left.left } },
      facts,
      use,
    );
  if (isAdditiveOperator(left.operator) && isNumber(left.right))
    return foldExpression(
      {
        ...expression,
        left: left.left,
        right: createNumber(
          left.operator === "+" ? rightValue - left.right.value : rightValue + left.right.value,
        ),
      },
      facts,
      use,
    );
  return undefined;
}

function foldAgainstZero(context: BinaryContext): Expression | undefined {
  const { expression, left, rightValue, facts, use } = context;
  if (use === "condition" && expression.operator === "!=" && rightValue === 0) return left;
  if (expression.operator === "!=" && rightValue === 0 && isBoolean(left)) return left;
  if (expression.operator === "==" && rightValue === 0 && (isBoolean(left) || use === "condition"))
    return negateExpression(left, facts, use);
  return undefined;
}

function foldAdditive(context: BinaryContext): Expression | undefined {
  const { expression, unchanged, facts, use } = context;
  if (!isAdditiveOperator(expression.operator)) return undefined;
  const folded = foldTrailingNumber(context);
  if (folded) return folded;
  const combined = combineLinear(unchanged, facts);
  if (combined && countNodes(combined) < countNodes(unchanged))
    return foldExpression(combined, facts, use);
  return undefined;
}

function foldTrailingNumber(context: BinaryContext): Expression | undefined {
  const { expression, left, rightValue, facts, use } = context;
  if (rightValue === undefined) return undefined;
  if (left.kind === "binary" && isAdditiveOperator(left.operator) && isNumber(left.right)) {
    const inner = left.operator === "+" ? left.right.value : -left.right.value;
    const total = inner + (expression.operator === "+" ? rightValue : -rightValue);
    return foldExpression(
      total >= 0
        ? createBinary("+", left.left, createNumber(total))
        : createBinary("-", left.left, createNumber(-total)),
      facts,
      use,
    );
  }
  if (
    left.kind === "binary" &&
    left.operator === "+" &&
    isNumber(left.left) &&
    !isNumber(left.right)
  )
    return foldExpression(
      createBinary(
        "+",
        createNumber(left.left.value + (expression.operator === "+" ? rightValue : -rightValue)),
        left.right,
      ),
      facts,
      use,
    );
  if (expression.operator === "+" && rightValue < 0)
    return foldExpression(createBinary("-", left, createNumber(-rightValue)), facts, use);
  return undefined;
}

function foldInnerChoice(context: BinaryContext): Expression | undefined {
  const { expression, leftValue, rightValue, unchanged, facts } = context;
  if (
    ARITHMETIC_OPERATORS.has(expression.operator) &&
    (leftValue !== undefined || rightValue !== undefined)
  )
    return splitOnInnerChoice(unchanged, unchanged, facts);
  return undefined;
}

function foldIdentity(context: BinaryContext): Expression | undefined {
  const { expression, left, right, leftValue, rightValue, facts } = context;
  switch (expression.operator) {
    case "+":
      if (rightValue === 0) return left;
      if (leftValue === 0) return right;
      return undefined;
    case "-":
      return rightValue === 0 ? left : undefined;
    case "*":
      if (rightValue === 1) return left;
      if (leftValue === 1) return right;
      if (rightValue === 0 && isEffectFree(left, facts)) return createNumber(0);
      if (leftValue === 0 && isEffectFree(right, facts)) return createNumber(0);
      return undefined;
    case "/":
      return foldDivision(context);
    case "|":
    case "^":
      if (rightValue === 0) return left;
      if (leftValue === 0) return right;
      return undefined;
    case "&":
      if (rightValue === 0 && isPure(left, facts)) return createNumber(0);
      if (leftValue === 0 && isPure(right, facts)) return createNumber(0);
      return undefined;
    case "<<":
    case ">>":
      return rightValue === 0 ? left : undefined;
    default:
      return undefined;
  }
}

function foldDivision(context: BinaryContext): Expression | undefined {
  const { left, rightValue, facts, use } = context;
  if (rightValue === 1) return left;
  if (rightValue === undefined || left.kind !== "binary" || left.operator !== "*") return undefined;
  if (rightValue > 1 && evaluateConstant(left.left, facts) === rightValue) return left.right;
  if (rightValue > 0 && isNumber(left.right) && left.right.value % rightValue === 0)
    return foldExpression(
      { ...left, right: createNumber(left.right.value / rightValue) },
      facts,
      use,
    );
  if (rightValue > 0 && isNumber(left.left) && left.left.value % rightValue === 0)
    return foldExpression(
      { ...left, left: left.right, right: createNumber(left.left.value / rightValue) },
      facts,
      use,
    );
  return undefined;
}

function foldBooleanXor(context: BinaryContext): Expression | undefined {
  const { expression, left, right, leftValue, rightValue, facts, use } = context;
  if (expression.operator !== "^") return undefined;
  if (rightValue === 1 && isBoolean(left)) return negateExpression(left, facts, use);
  if (leftValue === 1 && isBoolean(right)) return negateExpression(right, facts, use);
  return undefined;
}

function foldOrderingChoice(
  condition: Expression,
  consequent: Expression,
  alternative: Expression,
  facts: FoldingInputs,
): Expression | undefined {
  if (
    condition.kind !== "binary" ||
    !ORDERING_OPERATORS.has(condition.operator) ||
    !isQuiet(condition, facts)
  )
    return undefined;
  const isLarger = condition.operator === ">" || condition.operator === ">=";
  const createExtremum = (name: string): Expression => ({
    kind: "call",
    name,
    argumentList: [consequent, alternative],
    ...NO_POSITION,
  });
  if (
    isSameExpression(condition.left, consequent) &&
    isSameExpression(condition.right, alternative)
  )
    return createExtremum(isLarger ? MAXIMUM_BUILTIN : MINIMUM_BUILTIN);
  if (
    isSameExpression(condition.left, alternative) &&
    isSameExpression(condition.right, consequent)
  )
    return createExtremum(isLarger ? MINIMUM_BUILTIN : MAXIMUM_BUILTIN);
  return undefined;
}

function foldFlagChoice(
  condition: Expression,
  consequent: Expression,
  alternative: Expression,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression | undefined {
  const flag =
    condition.kind === "identifier"
      ? condition.name
      : condition.kind === "unary" &&
          condition.operator === "!" &&
          condition.expression.kind === "identifier"
        ? condition.expression.name
        : undefined;
  const flagValues = flag ? facts.valueSets?.get(flag) : undefined;
  if (
    !flag ||
    !flagValues ||
    ![...flagValues].every((value) => value === 0 || value === 1) ||
    !isNumber(consequent) ||
    !isNumber(alternative)
  )
    return undefined;
  const [whenOne, whenZero] =
    condition.kind === "identifier"
      ? [consequent.value, alternative.value]
      : [alternative.value, consequent.value];
  const scaled: Expression =
    whenOne - whenZero === 1
      ? createIdentifier(flag)
      : createBinary("*", createIdentifier(flag), createNumber(whenOne - whenZero));
  return foldExpression(
    whenZero === 0 ? scaled : createBinary("+", createNumber(whenZero), scaled),
    facts,
    use,
  );
}

function foldBooleanChoice(
  condition: Expression,
  consequent: Expression,
  alternative: Expression,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression | undefined {
  if (!isBoolean(condition) || !isNumber(consequent) || !isNumber(alternative)) return undefined;
  if (consequent.value === 1 && alternative.value === 0) return condition;
  if (consequent.value === 0 && alternative.value === 1)
    return negateExpression(condition, facts, use);
  return undefined;
}

function foldConditional(
  expression: ExpressionOf<"conditional">,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression {
  const condition = foldExpression(expression.condition, facts, "condition");
  const conditionValue = evaluateConstant(condition, facts);
  if (conditionValue !== undefined)
    return foldExpression(
      conditionValue !== 0 ? expression.whenTrue : expression.whenFalse,
      facts,
      use,
    );
  const split = splitOnInnerChoice(expression, condition, facts);
  if (split) return split;
  const [whenTrue, whenFalse] = getBranchValues(condition, facts);
  const consequent = foldExpression(
    whenTrue ? replaceName(expression.whenTrue, whenTrue) : expression.whenTrue,
    facts,
  );
  const alternative = foldExpression(
    whenFalse ? replaceName(expression.whenFalse, whenFalse) : expression.whenFalse,
    facts,
  );
  if (isQuiet(condition, facts) && isSameExpression(consequent, alternative)) return consequent;
  return (
    foldOrderingChoice(condition, consequent, alternative, facts) ??
    foldFlagChoice(condition, consequent, alternative, facts, use) ??
    foldBooleanChoice(condition, consequent, alternative, facts, use) ?? {
      ...expression,
      condition,
      whenTrue: consequent,
      whenFalse: alternative,
    }
  );
}

function foldAssign(expression: ExpressionOf<"assign">, facts: FoldingInputs): Expression {
  const value = foldExpression(expression.value, facts);
  const target = foldTarget(expression.target, facts);
  if (
    expression.operator === "=" &&
    target.kind === "identifier" &&
    value.kind === "binary" &&
    isAdditiveOperator(value.operator) &&
    value.left.kind === "identifier" &&
    value.left.name === target.name &&
    evaluateConstant(value.right, facts) === 1
  )
    return {
      kind: "update",
      operator: value.operator === "+" ? "++" : "--",
      isPrefix: true,
      target,
      line: expression.line,
      column: expression.column,
    };
  return { ...expression, target, value };
}

function foldExtremum(
  expression: ExpressionOf<"call">,
  argumentList: Expression[],
  facts: FoldingInputs,
): Expression | undefined {
  const [first, second] = argumentList;
  if (
    (expression.name !== MINIMUM_BUILTIN && expression.name !== MAXIMUM_BUILTIN) ||
    argumentList.length !== 2 ||
    !first ||
    !second
  )
    return undefined;
  const firstRange = computeRange(first, facts);
  const secondRange = computeRange(second, facts);
  if (!firstRange || !secondRange) return undefined;
  const isMinimum = expression.name === MINIMUM_BUILTIN;
  if (isMinimum ? firstRange[1] <= secondRange[0] : firstRange[0] >= secondRange[1]) return first;
  if (isMinimum ? secondRange[1] <= firstRange[0] : secondRange[0] >= firstRange[1]) return second;
  return undefined;
}

function foldCall(expression: ExpressionOf<"call">, facts: FoldingInputs): Expression {
  const argumentList = expression.argumentList.map((argument) => foldExpression(argument, facts));
  const isBuiltin = !facts.functions.has(expression.name);
  const clearColor = argumentList[CLEAR_COLOR_POSITION];
  if (
    expression.name === "rect_oled" &&
    isBuiltin &&
    clearColor &&
    isClearRectangle(argumentList, facts)
  )
    return { ...expression, name: "cls_oled", argumentList: [clearColor] };
  if (isBuiltin && PURE_BUILTINS.has(expression.name)) {
    const known = getKnownValues(argumentList.map((argument) => evaluateConstant(argument, facts)));
    const folded = known ? evaluateBuiltin(expression.name, known) : undefined;
    if (folded !== undefined) return createNumber(folded);
    const extremum = foldExtremum(expression, argumentList, facts);
    if (extremum) return extremum;
  }
  return { ...expression, argumentList };
}

const negateExpression = (
  expression: Expression,
  facts: FoldingInputs,
  use: ExpressionUse,
): Expression =>
  foldExpression({ kind: "unary", operator: "!", expression, ...NO_POSITION }, facts, use);

export const negateCondition = (expression: Expression, facts: FoldingInputs): Expression =>
  negateExpression(expression, facts, "condition");
