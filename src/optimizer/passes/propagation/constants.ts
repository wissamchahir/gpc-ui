import type { ExpressionUse } from "../../folding/fold.ts";
import { isUserTopLevel } from "../../syntax/user-top-levels.ts";
import type { FunctionTopLevel } from "../../syntax/user-top-levels.ts";
import { getCountingLoop } from "../../analysis/counting-loops.ts";
import {
  INITIAL_CALL_DEPTH,
  evaluatePureCall,
  evaluateWithEnvironment,
} from "../../folding/bindings.ts";
import {
  collectCalleeSets,
  collectBodyWrites,
  collectStatementWrites,
  collectWrites,
  isBarrierCall,
  isDroppable,
} from "../../analysis/reads-and-writes.ts";
import { foldExpression, getSingleIndex } from "../../folding/fold.ts";
import { computeRange } from "../../analysis/range.ts";
import { isPure } from "../../analysis/purity.ts";
import { forEachExpression, mapExpressionTree } from "../../../gpc/traverse.ts";
import { visitExpression } from "../../analysis/visit-expression.ts";
import { evaluateConstant } from "../../folding/constants.ts";
import { MAXIMUM_BUILTIN, MINIMUM_BUILTIN } from "../../analysis/builtins.ts";
import { createNumber, isNumber } from "../../syntax/create-nodes.ts";
import {
  ORDERING_OPERATORS,
  RELATIONAL_OPERATORS,
  isEqualityOperator,
} from "../../expression/operators.ts";
import type { Facts, FoldingFacts, ValueRange } from "../../analysis/facts.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

type RequiredFacts = FoldingFacts & Pick<Facts, "functionReads" | "functionWrites">;

const MAXIMUM_COMBINATIONS = 32;

function splitCases(
  expression: Expression,
  environment: Map<string, number>,
  facts: RequiredFacts,
): number | undefined {
  if (!isPure(expression, facts) && !(expression.kind === "binary" || expression.kind === "unary"))
    return undefined;
  const names = new Set<string>();
  let hasCalls = false;
  let hasImpureCall = false;
  visitExpression(expression, {
    read: (name) => names.add(name),
    call: (name) => {
      if (facts.functions.has(name)) {
        hasCalls = true;
        facts.functionReads.get(name)?.forEach((read) => names.add(read));
        if (!facts.pureFunctions.has(name)) hasImpureCall = true;
      }
    },
  });
  if (hasImpureCall) return undefined;
  const free = [...names].filter((name) => facts.scalars.has(name) && !environment.has(name));
  if (!free.length || !hasCalls) return undefined;
  if (free.some((name) => !facts.valueSets.has(name))) return undefined;
  const valueSets = facts.valueSets;
  let combinations: Map<string, number>[] = [new Map(environment)];
  for (const name of free) {
    combinations = combinations.flatMap((partial) =>
      [...(valueSets.get(name) ?? [])].map((value) => new Map(partial).set(name, value)),
    );
    if (combinations.length > MAXIMUM_COMBINATIONS) return undefined;
  }
  const lengths = new Map<string, number>();
  const collectLengths = (node: Expression): void => {
    const array = node.kind === "index" ? facts.arrays.get(node.name) : undefined;
    const sole = node.kind === "index" ? getSingleIndex(node) : undefined;
    if (array && sole?.kind === "identifier") {
      const length = array.values.length;
      lengths.set(sole.name, Math.min(lengths.get(sole.name) ?? length, length));
    }
    if (node.kind === "binary") {
      collectLengths(node.left);
      if (node.operator !== "&&" && node.operator !== "||") collectLengths(node.right);
    }
    if (node.kind === "unary") collectLengths(node.expression);
    if (node.kind === "conditional") collectLengths(node.condition);
  };
  collectLengths(expression);
  combinations = combinations.filter((combination) =>
    [...lengths].every(([name, length]) => {
      const value = combination.get(name);
      return value === undefined || (value >= 0 && value < length);
    }),
  );
  if (!combinations.length) return undefined;
  let shared: number | undefined;
  for (const combination of combinations) {
    const value = evaluateWithEnvironment(expression, combination, facts);
    if (value === undefined || (shared !== undefined && value !== shared)) return undefined;
    shared = value;
  }
  return shared;
}

interface ConstantEnvironment {
  readonly values: Map<string, number>;
  readonly excluded: Map<string, number>;
  readonly lowest: Map<string, number>;
  readonly highest: Map<string, number>;
}

type ScalarTest = (expression: Expression) => expression is Expression & { kind: "identifier" };

interface ScalarComparison {
  readonly name: string;
  readonly operator: string;
  readonly value: number;
}

interface BranchEnvironments {
  readonly known: ConstantEnvironment;
  readonly otherwise: ConstantEnvironment;
}

interface ExclusionContext {
  readonly environment: ConstantEnvironment;
  readonly facts: RequiredFacts;
  readonly getBoundedRange: (part: Expression) => ValueRange | undefined;
}

type ExclusionRule = (node: Expression, context: ExclusionContext) => Expression | undefined;

type VisitState = "visiting" | "done";

const createEnvironment = (): ConstantEnvironment => ({
  values: new Map(),
  excluded: new Map(),
  lowest: new Map(),
  highest: new Map(),
});

const copyEnvironment = (environment: ConstantEnvironment): ConstantEnvironment => ({
  values: new Map(environment.values),
  excluded: new Map(environment.excluded),
  lowest: new Map(environment.lowest),
  highest: new Map(environment.highest),
});

const isEnvironmentEmpty = (environment: ConstantEnvironment): boolean =>
  environment.values.size +
    environment.excluded.size +
    environment.lowest.size +
    environment.highest.size ===
  0;

function clearEnvironment(environment: ConstantEnvironment): void {
  environment.values.clear();
  environment.excluded.clear();
  environment.lowest.clear();
  environment.highest.clear();
}

function forgetName(environment: ConstantEnvironment, name: string): void {
  environment.values.delete(name);
  environment.excluded.delete(name);
  environment.lowest.delete(name);
  environment.highest.delete(name);
}

function intersectEnvironment(prior: ConstantEnvironment, environment: ConstantEnvironment): void {
  for (const key of ["values", "excluded", "lowest", "highest"] as const)
    for (const [name, value] of prior[key])
      if (environment[key].get(name) !== value) prior[key].delete(name);
}

const withoutPosition = <Value>(values: readonly Value[], position: number): Value[] =>
  values.filter((_, valuePosition) => valuePosition !== position);

function isRelationSatisfied(operator: string, value: number, limit: number): boolean {
  switch (operator) {
    case "<":
      return value < limit;
    case "<=":
      return value <= limit;
    case ">":
      return value > limit;
    case ">=":
      return value >= limit;
    case "==":
      return value === limit;
    case "!=":
      return value !== limit;
    default:
      throw new Error(`${operator} is not a relational operator`);
  }
}

function getBounds(
  name: string,
  environment: ConstantEnvironment,
  facts: RequiredFacts,
): ValueRange {
  const held = facts.valueSets.get(name);
  const range = facts.ranges.get(name);
  const low = Math.max(
    environment.lowest.get(name) ?? -Infinity,
    held ? Math.min(...held) : -Infinity,
    range ? range[0] : -Infinity,
  );
  const high = Math.min(
    environment.highest.get(name) ?? Infinity,
    held ? Math.max(...held) : Infinity,
    range ? range[1] : Infinity,
  );
  return [low, high];
}

const getExcludedValue = (
  environment: ConstantEnvironment,
  index: Expression | undefined,
): number | undefined =>
  index?.kind === "identifier" ? environment.excluded.get(index.name) : undefined;

function foldBoundedDivision(
  node: Expression,
  { facts, getBoundedRange }: ExclusionContext,
): Expression | undefined {
  if (
    node.kind !== "binary" ||
    (node.operator !== "%" && node.operator !== "/") ||
    !isNumber(node.right) ||
    node.right.value <= 0
  )
    return undefined;
  const range = computeRange(node.left, facts, getBoundedRange);
  if (
    !range ||
    range[0] <= -node.right.value ||
    range[1] >= node.right.value ||
    !isDroppable(node.left, facts)
  )
    return undefined;
  return node.operator === "%" ? node.left : createNumber(0);
}

type IdentifierComparison = Expression & {
  kind: "binary";
  left: Expression & { kind: "identifier" };
  right: Expression & { kind: "number" };
};

const isIdentifierComparedToNumber = (
  node: Expression,
  isOperator: (operator: string) => boolean,
): node is IdentifierComparison =>
  node.kind === "binary" &&
  isOperator(node.operator) &&
  node.left.kind === "identifier" &&
  isNumber(node.right);

function foldRelationInRange(
  node: Expression,
  { getBoundedRange }: ExclusionContext,
): Expression | undefined {
  if (!isIdentifierComparedToNumber(node, (operator) => ORDERING_OPERATORS.has(operator)))
    return undefined;
  const range = getBoundedRange(node.left);
  if (!range) return undefined;
  const limit = node.right.value;
  const isLowSatisfied = isRelationSatisfied(node.operator, range[0], limit);
  if (isLowSatisfied !== isRelationSatisfied(node.operator, range[1], limit)) return undefined;
  return createNumber(isLowSatisfied ? 1 : 0);
}

function foldEqualityOutsideRange(
  node: Expression,
  { getBoundedRange }: ExclusionContext,
): Expression | undefined {
  if (!isIdentifierComparedToNumber(node, isEqualityOperator)) return undefined;
  const range = getBoundedRange(node.left);
  if (!range || (node.right.value >= range[0] && node.right.value <= range[1])) return undefined;
  return createNumber(node.operator === "!=" ? 1 : 0);
}

function foldNegatedExcludedZero(
  node: Expression,
  { environment }: ExclusionContext,
): Expression | undefined {
  if (
    node.kind !== "unary" ||
    node.operator !== "!" ||
    node.expression.kind !== "identifier" ||
    environment.excluded.get(node.expression.name) !== 0
  )
    return undefined;
  return createNumber(0);
}

function foldEqualityWithExcluded(
  node: Expression,
  { environment }: ExclusionContext,
): Expression | undefined {
  if (
    !isIdentifierComparedToNumber(node, isEqualityOperator) ||
    environment.excluded.get(node.left.name) !== node.right.value
  )
    return undefined;
  return createNumber(node.operator === "!=" ? 1 : 0);
}

function foldTableComparison(
  node: Expression,
  { environment, facts }: ExclusionContext,
): Expression | undefined {
  if (
    node.kind !== "binary" ||
    !RELATIONAL_OPERATORS.has(node.operator) ||
    !isNumber(node.right) ||
    node.left.kind !== "index"
  )
    return undefined;
  const skipped = getExcludedValue(environment, getSingleIndex(node.left));
  if (skipped === undefined) return undefined;
  const table = facts.arrays.get(node.left.name)?.values;
  const limit = node.right.value;
  const rest = table ? withoutPosition(table, skipped) : [];
  const [firstRest] = rest;
  if (
    !table ||
    firstRest === undefined ||
    !rest.every(
      (value) =>
        isRelationSatisfied(node.operator, value, limit) ===
        isRelationSatisfied(node.operator, firstRest, limit),
    )
  )
    return undefined;
  return createNumber(isRelationSatisfied(node.operator, firstRest, limit) ? 1 : 0);
}

function foldMinimumOrMaximum(
  node: Expression,
  { environment, facts }: ExclusionContext,
): Expression | undefined {
  if (
    node.kind !== "call" ||
    (node.name !== MINIMUM_BUILTIN && node.name !== MAXIMUM_BUILTIN) ||
    node.argumentList.length !== 2 ||
    facts.functions.has(node.name)
  )
    return undefined;
  const lookupRange = (part: Expression): ValueRange | undefined => {
    if (part.kind !== "index") return undefined;
    const skipped = getExcludedValue(environment, getSingleIndex(part));
    if (skipped === undefined) return undefined;
    const rest = facts.arrays.get(part.name)?.values;
    const remaining = rest ? withoutPosition(rest, skipped) : undefined;
    return remaining && remaining.length
      ? [Math.min(...remaining), Math.max(...remaining)]
      : undefined;
  };
  const [firstArgument, secondArgument] = node.argumentList;
  const firstBounds = firstArgument ? computeRange(firstArgument, facts, lookupRange) : undefined;
  const secondBounds = secondArgument
    ? computeRange(secondArgument, facts, lookupRange)
    : undefined;
  if (!firstBounds || !secondBounds || !firstArgument || !secondArgument) return undefined;
  const isMinimum = node.name === MINIMUM_BUILTIN;
  const isFirstSmaller = isMinimum
    ? firstBounds[1] <= secondBounds[0]
    : firstBounds[0] >= secondBounds[1];
  const isSecondSmaller = isMinimum
    ? secondBounds[1] <= firstBounds[0]
    : secondBounds[0] >= firstBounds[1];
  if (isFirstSmaller && isDroppable(secondArgument, facts)) return firstArgument;
  if (isSecondSmaller && isDroppable(firstArgument, facts)) return secondArgument;
  return undefined;
}

function foldBoundedIndex(
  node: Expression,
  { environment, facts }: ExclusionContext,
): Expression | undefined {
  if (node.kind !== "index") return undefined;
  const soleIndex = getSingleIndex(node);
  if (
    soleIndex?.kind !== "identifier" ||
    (!environment.lowest.has(soleIndex.name) && !environment.highest.has(soleIndex.name))
  )
    return undefined;
  const table = facts.arrays.get(node.name)?.values;
  const [low, high] = getBounds(soleIndex.name, environment, facts);
  const reachable = table?.slice(Math.max(0, low), Math.min(table.length - 1, high) + 1) ?? [];
  const [firstReachable] = reachable;
  if (firstReachable === undefined || !reachable.every((value) => value === firstReachable))
    return undefined;
  return createNumber(firstReachable);
}

function foldExcludedIndex(
  node: Expression,
  { environment, facts }: ExclusionContext,
): Expression | undefined {
  if (node.kind !== "index") return undefined;
  const excluded = getExcludedValue(environment, getSingleIndex(node));
  if (excluded === undefined) return undefined;
  const values = facts.arrays.get(node.name)?.values;
  if (!values || excluded < 0 || excluded >= values.length) return undefined;
  const rest = withoutPosition(values, excluded);
  const [firstRest] = rest;
  if (firstRest === undefined || rest.some((value) => value !== firstRest)) return undefined;
  return createNumber(firstRest);
}

const EXCLUSION_RULES: readonly ExclusionRule[] = [
  foldBoundedDivision,
  foldRelationInRange,
  foldEqualityOutsideRange,
  foldNegatedExcludedZero,
  foldEqualityWithExcluded,
  foldTableComparison,
  foldMinimumOrMaximum,
  foldBoundedIndex,
  foldExcludedIndex,
];

function applyExclusions(
  expression: Expression,
  environment: ConstantEnvironment,
  facts: RequiredFacts,
  use: ExpressionUse,
): Expression {
  let isChanged = false;
  const context: ExclusionContext = {
    environment,
    facts,
    getBoundedRange: (part) =>
      part.kind === "identifier" &&
      (environment.lowest.has(part.name) || environment.highest.has(part.name))
        ? getBounds(part.name, environment, facts)
        : undefined,
  };
  const output = mapExpressionTree(expression, (node) => {
    for (const rule of EXCLUSION_RULES) {
      const replacement = rule(node, context);
      if (replacement === undefined) continue;
      isChanged = true;
      return replacement;
    }
    return node;
  });
  return isChanged ? foldExpression(output, facts, use) : expression;
}

function setOtherValue(
  environment: ConstantEnvironment,
  name: string,
  excluded: number,
  facts: RequiredFacts,
): void {
  const rest = [...(facts.valueSets.get(name) ?? [])].filter((value) => value !== excluded);
  const [only] = rest;
  if (rest.length === 1 && only !== undefined) environment.values.set(name, only);
}

function parseScalarComparison(
  condition: Expression,
  isScalar: ScalarTest,
): ScalarComparison | undefined {
  if (condition.kind !== "binary" || !isScalar(condition.left) || !isNumber(condition.right))
    return undefined;
  return { name: condition.left.name, operator: condition.operator, value: condition.right.value };
}

function learnBounds(
  { name, operator, value }: ScalarComparison,
  { known, otherwise }: BranchEnvironments,
): void {
  const isAbove = operator === ">" || operator === ">=";
  const edge = operator === ">" ? value + 1 : operator === "<" ? value - 1 : value;
  const raiseLowest = (environment: ConstantEnvironment, bound: number) =>
    environment.lowest.set(name, Math.max(environment.lowest.get(name) ?? -Infinity, bound));
  const lowerHighest = (environment: ConstantEnvironment, bound: number) =>
    environment.highest.set(name, Math.min(environment.highest.get(name) ?? Infinity, bound));
  if (isAbove) {
    raiseLowest(known, edge);
    lowerHighest(otherwise, edge - 1);
  } else {
    lowerHighest(known, edge);
    raiseLowest(otherwise, edge + 1);
  }
}

function learnFromComparison(
  comparison: ScalarComparison,
  branches: BranchEnvironments,
  facts: RequiredFacts,
): void {
  const { name, operator, value } = comparison;
  const { known, otherwise } = branches;
  if (operator === "==") {
    known.values.set(name, value);
    otherwise.excluded.set(name, value);
    setOtherValue(otherwise, name, value, facts);
    return;
  }
  if (operator === "!=") {
    otherwise.values.set(name, value);
    known.excluded.set(name, value);
    setOtherValue(known, name, value, facts);
    return;
  }
  if (ORDERING_OPERATORS.has(operator)) learnBounds(comparison, branches);
}

function learnFromCondition(
  condition: Expression,
  branches: BranchEnvironments,
  facts: RequiredFacts,
  isScalar: ScalarTest,
): void {
  const { known, otherwise } = branches;
  if (isScalar(condition)) {
    otherwise.values.set(condition.name, 0);
    known.excluded.set(condition.name, 0);
    setOtherValue(known, condition.name, 0, facts);
    return;
  }
  if (condition.kind === "unary" && condition.operator === "!" && isScalar(condition.expression)) {
    known.values.set(condition.expression.name, 0);
    otherwise.excluded.set(condition.expression.name, 0);
    setOtherValue(otherwise, condition.expression.name, 0, facts);
    return;
  }
  const comparison = parseScalarComparison(condition, isScalar);
  if (comparison) learnFromComparison(comparison, branches, facts);
}

export function propagateConstants(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  const parameters = new Set(
    topLevels.flatMap((topLevel) =>
      topLevel.kind === "function" ? topLevel.parameters.map((parameter) => parameter.name) : [],
    ),
  );
  const substitute = (expression: Expression, environment: ConstantEnvironment): Expression =>
    isEnvironmentEmpty(environment)
      ? expression
      : mapExpressionTree(expression, (node) => {
          const bound = node.kind === "identifier" ? environment.values.get(node.name) : undefined;
          return bound === undefined ? node : createNumber(bound);
        });
  const contexts = new Map<string, ConstantEnvironment>();
  const recordCall = (expression: Expression, environment: ConstantEnvironment) =>
    visitExpression(expression, {
      call: (name) => {
        if (!facts.functions.has(name)) return;
        const prior = contexts.get(name);
        if (prior) intersectEnvironment(prior, environment);
        else contexts.set(name, copyEnvironment(environment));
      },
    });
  const processExpression = (
    expression: Expression,
    environment: ConstantEnvironment,
    use: ExpressionUse = "value",
  ): Expression => {
    if (
      expression.kind === "call" &&
      facts.functions.has(expression.name) &&
      !isEnvironmentEmpty(environment)
    ) {
      const before = copyEnvironment(environment);
      const argumentList = expression.argumentList.map((argument) => {
        const folded = processExpression(argument, before);
        forgetWrites([argument], before);
        return folded;
      });
      recordCall({ ...expression, argumentList }, before);
      return { ...expression, argumentList };
    }
    const writes = collectWrites(expression);
    collectCalleeSets(expression, facts).writes.forEach((name) => writes.add(name));
    const substitutions = copyEnvironment(environment);
    writes.forEach((name) => forgetName(substitutions, name));
    recordCall(expression, substitutions);
    const folded = applyExclusions(
      foldExpression(substitute(expression, substitutions), facts, use),
      substitutions,
      facts,
      use,
    );
    if (isEnvironmentEmpty(substitutions)) return folded;
    let isChanged = false;
    const evaluated = mapExpressionTree(folded, (node) => {
      if (node.kind !== "call") return node;
      const value = evaluatePureCall(
        node.name,
        node.argumentList,
        substitutions.values,
        facts,
        INITIAL_CALL_DEPTH,
      );
      if (value === undefined) return node;
      isChanged = true;
      return createNumber(value);
    });
    return isChanged ? foldExpression(evaluated, facts, use) : folded;
  };
  const forgetWrites = (expressions: Expression[], environment: ConstantEnvironment) => {
    for (const expression of expressions) {
      collectWrites(expression).forEach((name) => forgetName(environment, name));
      collectCalleeSets(expression, facts).writes.forEach((name) => forgetName(environment, name));
      if (isBarrierCall(expression)) clearEnvironment(environment);
    }
  };
  const killWrites = (statement: Statement, environment: ConstantEnvironment) => {
    const { names, hasBarrierCall } = collectStatementWrites(statement, facts);
    names.forEach((name) => forgetName(environment, name));
    if (hasBarrierCall) clearEnvironment(environment);
  };
  const processList = (statements: Statement[], environment: ConstantEnvironment): Statement[] =>
    statements.map((statement) => processStatement(statement, environment));
  const processBranch = (statement: Statement, environment: ConstantEnvironment) => {
    const copiedEnvironment = copyEnvironment(environment);
    return processStatement(statement, copiedEnvironment);
  };
  const processExpressionStatement = (
    statement: Extract<Statement, { kind: "expression" }>,
    environment: ConstantEnvironment,
  ): Statement => {
    const expression = processExpression(statement.expression, environment);
    if (
      expression.kind === "assign" &&
      expression.operator === "=" &&
      expression.target.kind === "identifier" &&
      facts.scalars.has(expression.target.name)
    ) {
      const name = expression.target.name;
      const stored = evaluateConstant(expression.value, facts);
      if (stored !== undefined && environment.values.get(name) === stored)
        return { kind: "empty", line: statement.line, column: statement.column };
      forgetWrites([statement.expression], environment);
      if (stored !== undefined) environment.values.set(name, stored);
      return { ...statement, expression };
    }
    forgetWrites([statement.expression], environment);
    return { ...statement, expression };
  };
  const processIf = (
    statement: Extract<Statement, { kind: "if" }>,
    environment: ConstantEnvironment,
  ): Statement => {
    const split = splitCases(statement.condition, environment.values, facts);
    const condition =
      split !== undefined
        ? createNumber(split)
        : processExpression(statement.condition, environment, "condition");
    forgetWrites([statement.condition], environment);
    const known = copyEnvironment(environment),
      otherwise = copyEnvironment(environment);
    const isScalar: ScalarTest = (candidate): candidate is Expression & { kind: "identifier" } =>
      candidate.kind === "identifier" &&
      (facts.scalars.has(candidate.name) || parameters.has(candidate.name));
    learnFromCondition(condition, { known, otherwise }, facts, isScalar);
    const processed: Statement = {
      ...statement,
      condition,
      then: processBranch(statement.then, known),
      otherwise: statement.otherwise ? processBranch(statement.otherwise, otherwise) : null,
    };
    killWrites(statement.then, environment);
    if (statement.otherwise) killWrites(statement.otherwise, environment);
    return processed;
  };
  const processInitializer = (
    expression: Expression,
    environment: ConstantEnvironment,
  ): Expression => {
    const right = processExpression(expression, environment);
    forgetWrites([expression], environment);
    if (
      right.kind === "assign" &&
      right.operator === "=" &&
      right.target.kind === "identifier" &&
      facts.scalars.has(right.target.name) &&
      isNumber(right.value)
    )
      environment.values.set(right.target.name, right.value.value);
    return right;
  };
  const createLoopEnvironment = (
    statement: Extract<Statement, { kind: "while" | "do" | "for" }>,
    environment: ConstantEnvironment,
  ): ConstantEnvironment => {
    const inner = copyEnvironment(environment);
    const counter = statement.kind === "for" ? getCountingLoop(statement) : undefined;
    if (counter) {
      const writes = collectStatementWrites(statement.body, facts);
      if (!writes.hasBarrierCall && !writes.names.has(counter.name))
        inner.lowest.set(counter.name, counter.start);
    }
    return inner;
  };
  const processForLoop = (
    statement: Extract<Statement, { kind: "for" }>,
    environment: ConstantEnvironment,
  ): Statement => {
    const initializers = statement.initializers.map((expression) =>
      processInitializer(expression, environment),
    );
    killWrites(statement, environment);
    const inner = createLoopEnvironment(statement, environment);
    return {
      ...statement,
      initializers,
      condition: statement.condition
        ? processExpression(statement.condition, inner, "condition")
        : null,
      step: statement.step.map((expression) => processExpression(expression, inner)),
      body: processStatement(statement.body, inner),
    };
  };
  const processConditionLoop = (
    statement: Extract<Statement, { kind: "while" | "do" }>,
    environment: ConstantEnvironment,
  ): Statement => {
    killWrites(statement, environment);
    const inner = createLoopEnvironment(statement, environment);
    return {
      ...statement,
      condition: processExpression(statement.condition, inner, "condition"),
      body: processStatement(statement.body, inner),
    };
  };
  const processSwitch = (
    statement: Extract<Statement, { kind: "switch" }>,
    environment: ConstantEnvironment,
  ): Statement => {
    const expression = processExpression(statement.expression, environment);
    forgetWrites([statement.expression], environment);
    const through = new Set<string>();
    let hasThroughCall = false;
    const cases = statement.cases.map((switchCase) => {
      const copiedEnvironment = copyEnvironment(environment);
      through.forEach((name) => forgetName(copiedEnvironment, name));
      if (hasThroughCall) clearEnvironment(copiedEnvironment);
      const body = processList(switchCase.body, copiedEnvironment);
      const last = switchCase.body[switchCase.body.length - 1];
      if (last && (last.kind === "break" || last.kind === "return" || last.kind === "continue")) {
        through.clear();
        hasThroughCall = false;
      } else {
        const switchWrites = collectBodyWrites(switchCase.body, facts);
        switchWrites.names.forEach((name) => through.add(name));
        if (switchWrites.hasBarrierCall) hasThroughCall = true;
      }
      return { ...switchCase, body };
    });
    killWrites(statement, environment);
    return { ...statement, expression, cases };
  };
  const processStatement = (statement: Statement, environment: ConstantEnvironment): Statement => {
    switch (statement.kind) {
      case "expression":
        return processExpressionStatement(statement, environment);
      case "block":
        return { ...statement, body: processList(statement.body, environment) };
      case "if":
        return processIf(statement, environment);
      case "while":
      case "do":
        return processConditionLoop(statement, environment);
      case "for":
        return processForLoop(statement, environment);
      case "switch":
        return processSwitch(statement, environment);
      case "return":
        return {
          ...statement,
          value: statement.value ? processExpression(statement.value, environment) : null,
        };
      case "break":
      case "continue":
      case "declaration":
      case "empty":
        return statement;
      default: {
        const unreachable: never = statement;
        return unreachable;
      }
    }
  };
  const first = topLevels.map((topLevel): TopLevel => {
    if (!isUserTopLevel(topLevel) || topLevel.kind === "function") return topLevel;
    return { ...topLevel, body: processList(topLevel.body, createEnvironment()) };
  });
  const callees = new Map<string, Set<string>>();
  for (const topLevel of topLevels) {
    if (topLevel.kind !== "function") continue;
    const called = new Set<string>();
    forEachExpression(topLevel.body, (expression) =>
      visitExpression(expression, {
        call: (name) => {
          if (facts.functions.has(name) && name !== topLevel.name) called.add(name);
        },
      }),
    );
    callees.set(topLevel.name, called);
  }
  const order: string[] = [];
  const states = new Map<string, VisitState>();
  const cyclic = new Set<string>();
  const visit = (name: string) => {
    const state = states.get(name);
    if (state === "done") return;
    if (state === "visiting") {
      cyclic.add(name);
      return;
    }
    states.set(name, "visiting");
    for (const callee of callees.get(name) ?? []) visit(callee);
    states.set(name, "done");
    order.push(name);
  };
  for (const name of callees.keys()) visit(name);
  order.reverse();
  const done = new Map<string, TopLevel>();
  for (const name of order) {
    const functionTopLevel = topLevels.find(
      (topLevel): topLevel is FunctionTopLevel =>
        topLevel.kind === "function" && topLevel.name === name,
    );
    if (!functionTopLevel) continue;
    const prior = cyclic.has(name) ? undefined : contexts.get(name);
    const context = prior ? copyEnvironment(prior) : createEnvironment();
    for (const written of facts.functionWrites.get(name) ?? []) forgetName(context, written);
    for (const parameter of functionTopLevel.parameters) forgetName(context, parameter.name);
    done.set(name, { ...functionTopLevel, body: processList(functionTopLevel.body, context) });
  }
  return first.map((topLevel): TopLevel =>
    topLevel.kind === "function" ? (done.get(topLevel.name) ?? topLevel) : topLevel,
  );
}
