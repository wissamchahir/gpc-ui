import { TYPE_SIZES, foldBinaryOperation, foldUnaryOperation } from "../gpc/integer/arithmetic.ts";
import {
  SIGNED_BYTE_MAXIMUM,
  SIGNED_BYTE_MINIMUM,
  SIGNED_WORD_MAXIMUM,
  SIGNED_WORD_MINIMUM,
  UNSIGNED_BYTE_MAXIMUM,
} from "../gpc/integer/limits.ts";
import { MAXIMUM_VARIABLES, type Analysis } from "../gpc/analysis/analyze.ts";
import { collectReachable } from "../gpc/analysis/collect-reachable.ts";
import {
  forEachChildExpression,
  forEachStatement,
  listStatementExpressions,
} from "../gpc/traverse.ts";
import { analyzeSource } from "../gpc/analyze-source.ts";
import type {
  ConstantValue,
  Expression,
  Statement,
  TopLevel,
  VariableDeclaration,
} from "../gpc/ast.ts";
import type { PoolRecord } from "./program.ts";

const MAXIMUM_BYTECODE = 65519;
const MAXIMUM_STACK = 1024;
const BUDGET_WARNING_SHARE = 0.9;
const BYTECODE_BASE = -86;
const BYTECODE_SCALE = 1.0304;
const STACK_FRAME = 2;
const COMBO_SLOTS = 3;
const NUMBER_LOCALE = "en-US";
const INDEXED_INCREMENT_PLACE_COUNT = 2;
const INDEXED_INCREMENT_BASE = 7;
const MAXIMUM_LOOKUP_ENTRIES = 4;
const ONE_BYTE_ENTRY_WIDTH = 1;
const TWO_BYTE_ENTRY_WIDTH = 2;
const INCREMENT_STACK_DEPTH = 2;
const VARIABLE_LABEL_PREFIX = "var ";
const CONSTANT_LABEL_PREFIX = "const ";

const BUDGET_PARTS = ["bytecode", "variables", "stack"] as const;
type BudgetPart = (typeof BUDGET_PARTS)[number];

export const ZEN_LIMITS = {
  bytecode: MAXIMUM_BYTECODE,
  variables: MAXIMUM_VARIABLES,
  stack: MAXIMUM_STACK,
} as const satisfies Record<BudgetPart, number>;

export interface Budget {
  readonly bytecode: number;
  readonly variables: number;
  readonly stack: number;
}

const COST = {
  number8: 2,
  number16: 3,
  number32: 5,
  variable: 3,
  store: 3,
  index: 3,
  constIndex8: 1,
  constIndexWide: 5,
  operator: 1,
  increment: 3,
  incrementInExpression: 6,
  jump: 3,
  switchStart: 4,
  switchCase: 3,
  doWhile: 4,
  builtin: 1,
  call: 5,
  return: 2,
  combo: 50,
  comboRun: 5,
  comboControl: 15,
  comboCall: 49,
  wait: 15,
  constArray: 3,
  stringLiteral: 6,
  data: 3,
  entryArray: 2,
  lookupStart: 11,
  lookupEach: 7,
  tableStart: 29,
  tableIndex: 17,
} as const;

const BUILTIN_EXTRA: Readonly<Record<string, number>> = {
  rect_oled: -2,
  line_oled: -2,
  circle_oled: -2,
  printf: -1,
  pixel_oled: 0,
  get_pvar: 2,
  set_pvar: 2,
};

const COMBO_CONTROL = new Set([
  "combo_run",
  "combo_stop",
  "combo_restart",
  "combo_suspend",
  "combo_resume",
]);

const getNumberCost = (value: number): number => {
  if (value >= SIGNED_BYTE_MINIMUM && value <= SIGNED_BYTE_MAXIMUM) return COST.number8;
  if (value >= SIGNED_WORD_MINIMUM && value <= SIGNED_WORD_MAXIMUM) return COST.number16;
  return COST.number32;
};

function foldConstantIndex(expression: Extract<Expression, { kind: "index" }>): number | undefined {
  if (
    expression.reference?.kind !== "constantData" ||
    expression.reference.data.type === "string" ||
    expression.reference.data.type === "image"
  )
    return undefined;
  const indexes: number[] = [];
  for (const indexExpression of expression.index) {
    const foldedIndex = foldConstant(indexExpression);
    if (foldedIndex === undefined) return undefined;
    indexes.push(foldedIndex);
  }
  const [firstIndex, secondIndex] = indexes;
  const [, secondDimension] = expression.reference.data.dimensions;
  if (firstIndex === undefined) return undefined;
  if (expression.reference.data.dimensions.length !== 2)
    return expression.reference.data.values[firstIndex];
  if (secondIndex === undefined || secondDimension === undefined) return undefined;
  return expression.reference.data.values[firstIndex * secondDimension + secondIndex];
}

function foldConstant(expression: Expression): number | undefined {
  switch (expression.kind) {
    case "number":
      return expression.value;
    case "sizeof":
    case "identifier":
      return expression.reference?.kind === "const" ? expression.reference.value : undefined;
    case "index":
      return foldConstantIndex(expression);
    case "unary": {
      const operand = foldConstant(expression.expression);
      if (operand === undefined) return undefined;
      return foldUnaryOperation(expression.operator, operand);
    }
    case "binary": {
      const left = foldConstant(expression.left);
      const right = foldConstant(expression.right);
      if (left === undefined || right === undefined) return undefined;
      return foldBinaryOperation(expression.operator, left, right);
    }
    case "conditional": {
      const foldedCondition = foldConstant(expression.condition);
      return foldedCondition === undefined
        ? undefined
        : foldConstant(foldedCondition !== 0 ? expression.whenTrue : expression.whenFalse);
    }
    case "string":
    case "call":
    case "update":
    case "assign":
    case "address":
      break;
    default:
      expression satisfies never;
  }
  return undefined;
}

type IndexExpression = Extract<Expression, { kind: "index" }>;
type ConstantTopLevel = Extract<TopLevel, { kind: "const" }>;

function hasConstantIndexes(expression: IndexExpression): boolean {
  return expression.index.every((indexExpression) => foldConstant(indexExpression) !== undefined);
}

function measureIndexes(expression: IndexExpression, indexed: Set<string>): number {
  return expression.index.reduce(
    (total, indexExpression) => total + measureExpression(indexExpression, indexed),
    0,
  );
}

function measurePlace(expression: Expression, indexed: Set<string>): number {
  if (expression.kind !== "index") return 0;
  if (expression.reference?.kind === "global" && hasConstantIndexes(expression)) return 0;
  return measureIndexes(expression, indexed);
}

function isIndexedPlace(target: Expression, indexed: Set<string>): boolean {
  return target.kind === "index" && measurePlace(target, indexed) > 0;
}

function measureIndex(expression: IndexExpression, indexed: Set<string>): number {
  const indexesCost = measureIndexes(expression, indexed);
  if (expression.reference?.kind !== "constantData")
    return measurePlace(expression, indexed) + COST.index;
  const type = expression.reference.data.type;
  if (!hasConstantIndexes(expression)) indexed.add(expression.name);
  if (type === "string" && hasConstantIndexes(expression)) return COST.number16;
  return (
    indexesCost +
    (type === "int8" || type === "uint8" ? COST.constIndex8 : COST.constIndexWide) +
    (expression.index.length - 1) * COST.tableIndex
  );
}

function measureCall(
  expression: Extract<Expression, { kind: "call" }>,
  indexed: Set<string>,
): number {
  const argumentList = expression.argumentList.reduce(
    (total, argument) =>
      total + (argument.reference?.kind === "combo" ? 0 : measureExpression(argument, indexed)),
    0,
  );
  if (expression.reference?.kind === "function") return argumentList + COST.call;
  if (expression.name === "wait") return argumentList + COST.wait;
  if (expression.name === "call") return COST.comboCall;
  if (expression.name === "combo_run") return COST.comboRun;
  if (COMBO_CONTROL.has(expression.name)) return COST.comboControl;
  return argumentList + COST.builtin + (BUILTIN_EXTRA[expression.name] ?? 0);
}

function measureExpression(expression: Expression, indexed: Set<string>): number {
  const value = foldConstant(expression);
  if (value !== undefined) return getNumberCost(value);
  switch (expression.kind) {
    case "number":
    case "sizeof":
      return COST.number8;
    case "string":
      return expression.value.length + COST.stringLiteral;
    case "identifier":
      return COST.variable;
    case "index":
      return measureIndex(expression, indexed);
    case "call":
      return measureCall(expression, indexed);
    case "unary":
      return measureExpression(expression.expression, indexed) + COST.operator;
    case "binary":
      return (
        measureExpression(expression.left, indexed) +
        measureExpression(expression.right, indexed) +
        COST.operator
      );
    case "conditional": {
      const foldedCondition = foldConstant(expression.condition);
      if (foldedCondition !== undefined)
        return measureExpression(
          foldedCondition !== 0 ? expression.whenTrue : expression.whenFalse,
          indexed,
        );
      return (
        measureExpression(expression.condition, indexed) +
        COST.jump +
        measureExpression(expression.whenTrue, indexed) +
        COST.jump +
        measureExpression(expression.whenFalse, indexed)
      );
    }
    case "update":
      return isIndexedPlace(expression.target, indexed)
        ? INDEXED_INCREMENT_PLACE_COUNT * measurePlace(expression.target, indexed) +
            INDEXED_INCREMENT_BASE
        : COST.incrementInExpression;
    case "assign": {
      const value =
        measureExpression(expression.value, indexed) +
        measurePlace(expression.target, indexed) +
        COST.store;
      if (expression.operator === "=") return value;
      return value + measurePlace(expression.target, indexed) + COST.variable + COST.operator;
    }
    case "address":
      return COST.number16;
    default:
      return expression satisfies never;
  }
}

function measureCondition(expression: Expression, indexed: Set<string>): number {
  if (
    expression.kind === "binary" &&
    (expression.operator === "==" || expression.operator === "!=") &&
    foldConstant(expression.right) === 0 &&
    foldConstant(expression.left) === undefined
  )
    return (
      measureExpression(expression.left, indexed) +
      (expression.operator === "==" ? COST.operator : 0)
    );
  return measureExpression(expression, indexed);
}

function measureStatementExpression(expression: Expression, indexed: Set<string>): number {
  return expression.kind === "update" && !isIndexedPlace(expression.target, indexed)
    ? COST.increment
    : measureExpression(expression, indexed);
}

function measureStatementExpressions(list: readonly Expression[], indexed: Set<string>): number {
  return list.reduce(
    (total, expression) => total + measureStatementExpression(expression, indexed),
    0,
  );
}

function measureStatements(list: readonly (Statement | null)[], indexed: Set<string>): number {
  return list.reduce((total, child) => total + measureStatement(child, indexed), 0);
}

function measureDeclaration(declaration: VariableDeclaration, indexed: Set<string>): number {
  return declaration.items.reduce(
    (total, item) =>
      total + (item.initializer ? measureExpression(item.initializer, indexed) + COST.store : 0),
    0,
  );
}

function measureStatement(statement: Statement | null, indexed: Set<string>): number {
  if (!statement) return 0;
  switch (statement.kind) {
    case "block":
      return measureStatements(statement.body, indexed);
    case "if": {
      const foldedCondition = foldConstant(statement.condition);
      if (foldedCondition !== undefined)
        return measureStatement(
          foldedCondition !== 0 ? statement.then : statement.otherwise,
          indexed,
        );
      return (
        measureCondition(statement.condition, indexed) +
        COST.jump +
        measureStatement(statement.then, indexed) +
        (statement.otherwise ? COST.jump + measureStatement(statement.otherwise, indexed) : 0)
      );
    }
    case "while": {
      const foldedCondition = foldConstant(statement.condition);
      if (foldedCondition === 0) return 0;
      return (
        (foldedCondition === undefined
          ? measureCondition(statement.condition, indexed) + COST.jump
          : 0) +
        measureStatement(statement.body, indexed) +
        COST.jump
      );
    }
    case "do":
      return (
        measureStatement(statement.body, indexed) +
        measureExpression(statement.condition, indexed) +
        COST.doWhile
      );
    case "for":
      return (
        measureStatementExpressions(statement.initializers, indexed) +
        (statement.condition ? measureExpression(statement.condition, indexed) : 0) +
        COST.jump +
        measureStatement(statement.body, indexed) +
        measureStatementExpressions(statement.step, indexed) +
        COST.jump
      );
    case "switch":
      return (
        measureExpression(statement.expression, indexed) +
        COST.switchStart +
        statement.cases.reduce(
          (total, switchCase) =>
            total + COST.switchCase + measureStatements(switchCase.body, indexed),
          0,
        )
      );
    case "break":
    case "continue":
      return COST.jump;
    case "return":
      return (statement.value ? measureExpression(statement.value, indexed) : 0) + COST.return;
    case "expression":
      return measureStatementExpression(statement.expression, indexed);
    case "declaration":
      return measureDeclaration(statement.declaration, indexed);
    case "empty":
      return 0;
    default:
      return statement satisfies never;
  }
}

function countStringBytes(value: ConstantValue): number {
  if (Array.isArray(value))
    return value.reduce((total: number, child) => total + countStringBytes(child), 0);
  return value.kind === "string" ? value.value.length + 1 : 0;
}

function countValues(value: ConstantValue): number {
  if (Array.isArray(value))
    return value.reduce((total: number, child) => total + countValues(child), 0);
  return 1;
}

function measureLookup(entries: number, dataByteCount: number): number {
  if (entries <= MAXIMUM_LOOKUP_ENTRIES) return COST.lookupStart + COST.lookupEach * entries;
  const entryWidth =
    dataByteCount > UNSIGNED_BYTE_MAXIMUM ? TWO_BYTE_ENTRY_WIDTH : ONE_BYTE_ENTRY_WIDTH;
  return COST.tableStart + entries * entryWidth;
}

function measureEntryArray(
  name: string,
  value: ConstantValue,
  dataByteCount: number,
  indexed: ReadonlySet<string>,
): number {
  const entries = Array.isArray(value) ? value.length : 1;
  const lookup = indexed.has(name) ? measureLookup(entries, dataByteCount) : 0;
  return COST.entryArray + dataByteCount + lookup;
}

function measureConstant(topLevel: ConstantTopLevel, indexed: ReadonlySet<string>): number {
  const width = TYPE_SIZES[topLevel.type];
  if (width !== undefined) return COST.constArray + countValues(topLevel.value) * width;
  if (topLevel.type === "string")
    return measureEntryArray(
      topLevel.name,
      topLevel.value,
      countStringBytes(topLevel.value),
      indexed,
    );
  if (topLevel.type === "image")
    return measureEntryArray(topLevel.name, topLevel.value, countValues(topLevel.value), indexed);
  return 0;
}

function createTopLevelLabel(topLevel: TopLevel): string {
  if (topLevel.kind === "function" || topLevel.kind === "combo") return topLevel.name;
  if (topLevel.kind === "variable")
    return VARIABLE_LABEL_PREFIX + topLevel.declaration.items.map((item) => item.name).join(",");
  return topLevel.kind;
}

function measureTopLevel(topLevel: TopLevel, indexed: Set<string>): number {
  switch (topLevel.kind) {
    case "variable":
      return measureDeclaration(topLevel.declaration, indexed);
    case "init":
    case "main":
      return measureStatements(topLevel.body, indexed);
    case "function":
      return (
        measureStatements(topLevel.body, indexed) +
        (topLevel.body.at(-1)?.kind !== "return" ? COST.return : 0)
      );
    case "combo":
      return COST.combo + measureStatements(topLevel.body, indexed);
    case "define":
    case "enum":
    case "const":
    case "data":
    case "remap":
    case "unmap":
      return 0;
    default:
      return topLevel satisfies never;
  }
}

export function measureProgramBytecode(
  topLevels: readonly TopLevel[],
  pool: readonly PoolRecord[],
  reportPart?: (name: string, bytes: number) => void,
): number {
  const indexed = new Set<string>();
  const reached = findReachableNames(topLevels);

  let bytes = 0;
  for (const topLevel of topLevels) {
    if ((topLevel.kind === "function" || topLevel.kind === "combo") && !reached.has(topLevel.name))
      continue;
    const topLevelBytes = measureTopLevel(topLevel, indexed);
    bytes += topLevelBytes;
    if (topLevelBytes > 0) reportPart?.(createTopLevelLabel(topLevel), topLevelBytes);
  }
  for (const topLevel of topLevels) {
    if (topLevel.kind === "data") bytes += topLevel.values.length + COST.data;
    if (topLevel.kind !== "const") continue;
    const constantBytes = measureConstant(topLevel, indexed);
    bytes += constantBytes;
    reportPart?.(CONSTANT_LABEL_PREFIX + topLevel.name, constantBytes);
  }
  for (const record of pool) if (record.kind === "adt") bytes += record.bytes.length;
  return bytes;
}

function listReferencedNames(
  statements: Statement[],
  expressions: readonly (Expression | null)[],
): string[] {
  const names: string[] = [];
  const visitExpression = (expression: Expression | null): void => {
    if (!expression) return;
    switch (expression.kind) {
      case "identifier":
        names.push(expression.name);
        return;
      case "call":
        names.push(expression.name);
        forEachChildExpression(expression, visitExpression);
        return;
      case "assign":
        visitExpression(expression.target);
        visitExpression(expression.value);
        return;
      case "update":
        visitExpression(expression.target);
        return;
      case "index":
      case "unary":
      case "binary":
      case "conditional":
        forEachChildExpression(expression, visitExpression);
        return;
      case "number":
      case "string":
      case "sizeof":
      case "address":
        return;
      default:
        expression satisfies never;
    }
  };
  forEachStatement(statements, (statement) => {
    listStatementExpressions(statement).forEach(visitExpression);
    if (statement.kind === "declaration")
      statement.declaration.items.forEach((item) => visitExpression(item.initializer));
  });
  expressions.forEach(visitExpression);
  return names;
}

function findReachableNames(topLevels: readonly TopLevel[]): Set<string> {
  const named = new Map<string, Statement[]>();
  for (const topLevel of topLevels)
    if (topLevel.kind === "function" || topLevel.kind === "combo")
      named.set(topLevel.name, topLevel.body);
  const listNamed = (statements: Statement[], expressions: readonly (Expression | null)[] = []) =>
    listReferencedNames(statements, expressions).filter((name) => named.has(name));
  const roots = topLevels.flatMap((topLevel) => {
    if (topLevel.kind === "init" || topLevel.kind === "main") return listNamed(topLevel.body);
    if (topLevel.kind === "variable")
      return listNamed(
        [],
        topLevel.declaration.items.map((item) => item.initializer),
      );
    return [];
  });
  return collectReachable(roots, (name) => listNamed(named.get(name) ?? []));
}

export function measureSourceBytecode(source: string): number | null {
  const analyzed = analyzeSource(source);
  return analyzed.kind === "failed"
    ? null
    : measureProgramBytecode(analyzed.topLevels, analyzed.analysis.pool);
}

export function estimateBudget(source: string): Budget | null {
  const analyzed = analyzeSource(source);
  return analyzed.kind === "failed"
    ? null
    : estimateProgramBudget(analyzed.topLevels, analyzed.analysis);
}

export function estimateProgramBudget(topLevels: readonly TopLevel[], analysis: Analysis): Budget {
  const reached = findReachableNames(topLevels);
  const variables =
    analysis.memorySize +
    COMBO_SLOTS * [...analysis.combos.keys()].filter((name) => reached.has(name)).length;
  return {
    bytecode: Math.max(
      0,
      Math.round(BYTECODE_BASE + BYTECODE_SCALE * measureProgramBytecode(topLevels, analysis.pool)),
    ),
    variables,
    stack: variables + measureStackDepth(topLevels),
  };
}

function measureStackDepth(topLevels: readonly TopLevel[]): number {
  const functions = new Map<string, Extract<TopLevel, { kind: "function" }>>();
  for (const topLevel of topLevels)
    if (topLevel.kind === "function") functions.set(topLevel.name, topLevel);
  const depths = new Map<string, number>();

  const measureExpressionDepth = (expression: Expression | null): number => {
    if (!expression) return 0;
    switch (expression.kind) {
      case "index":
        return Math.max(1, ...expression.index.map(measureExpressionDepth));
      case "call": {
        const argumentList = Math.max(
          0,
          ...expression.argumentList.map(
            (argument, argumentIndex) => argumentIndex + measureExpressionDepth(argument),
          ),
        );
        const declaration = functions.get(expression.name);
        return Math.max(
          1,
          argumentList,
          declaration ? expression.argumentList.length + measureFunctionDepth(declaration) : 0,
        );
      }
      case "unary":
        return measureExpressionDepth(expression.expression);
      case "update":
        return INCREMENT_STACK_DEPTH;
      case "binary":
        return Math.max(
          measureExpressionDepth(expression.left),
          1 + measureExpressionDepth(expression.right),
        );
      case "conditional":
        return Math.max(
          measureExpressionDepth(expression.condition),
          measureExpressionDepth(expression.whenTrue),
          measureExpressionDepth(expression.whenFalse),
        );
      case "assign":
        return (
          Math.max(1, measureExpressionDepth(expression.value)) +
          (expression.target.kind === "index" ? 1 : 0)
        );
      case "number":
      case "string":
      case "identifier":
      case "sizeof":
      case "address":
        break;
      default:
        expression satisfies never;
    }
    return 1;
  };
  const measureStatementDepth = (statement: Statement | null): number => {
    if (!statement) return 0;
    switch (statement.kind) {
      case "block":
        return Math.max(0, ...statement.body.map(measureStatementDepth));
      case "if":
        return Math.max(
          measureExpressionDepth(statement.condition),
          measureStatementDepth(statement.then),
          measureStatementDepth(statement.otherwise),
        );
      case "while":
      case "do":
        return Math.max(
          measureExpressionDepth(statement.condition),
          measureStatementDepth(statement.body),
        );
      case "for":
        return Math.max(
          0,
          ...statement.initializers.map(measureExpressionDepth),
          measureExpressionDepth(statement.condition),
          ...statement.step.map(measureExpressionDepth),
          measureStatementDepth(statement.body),
        );
      case "switch":
        return Math.max(
          measureExpressionDepth(statement.expression),
          ...statement.cases.map((switchCase) =>
            Math.max(0, ...switchCase.body.map(measureStatementDepth)),
          ),
        );
      case "return":
        return measureExpressionDepth(statement.value);
      case "expression":
        return measureExpressionDepth(statement.expression);
      case "break":
      case "continue":
      case "declaration":
      case "empty":
        break;
      default:
        statement satisfies never;
    }
    return 0;
  };
  const measureFunctionDepth = ({
    name,
    body,
  }: Extract<TopLevel, { kind: "function" }>): number => {
    const known = depths.get(name);
    if (known !== undefined) return known;
    depths.set(name, STACK_FRAME);
    const depth = STACK_FRAME + Math.max(0, ...body.map(measureStatementDepth));
    depths.set(name, depth);
    return depth;
  };
  let deepest = 0;
  for (const topLevel of topLevels)
    if (topLevel.kind === "main" || topLevel.kind === "init" || topLevel.kind === "combo")
      deepest = Math.max(deepest, ...topLevel.body.map(measureStatementDepth));
  return deepest;
}

interface BudgetLine {
  readonly part: BudgetPart;
  readonly used: number;
  readonly maximum: number;
  readonly remaining: number;
  readonly share: number;
  readonly isWarning: boolean;
}

export function createBudgetLines(budget: Budget): BudgetLine[] {
  return BUDGET_PARTS.map((part) => {
    const used = budget[part];
    const maximum = ZEN_LIMITS[part];
    const share = used / maximum;
    return {
      part,
      used,
      maximum,
      remaining: maximum - used,
      share,
      isWarning: share >= BUDGET_WARNING_SHARE,
    };
  });
}

const UNITS = {
  bytecode: "byte",
  variables: "variable slot",
  stack: "stack slot",
} satisfies Record<BudgetPart, string>;

export function describeCapacity(part: BudgetPart, amount: number): string {
  const count = amount.toLocaleString(NUMBER_LOCALE);
  return `${count} ${UNITS[part]}${amount === 1 ? "" : "s"}`;
}

function describeExcess({ part, maximum, remaining }: BudgetLine): string {
  const excess = describeCapacity(part, -remaining);
  const limit = maximum.toLocaleString(NUMBER_LOCALE);
  switch (part) {
    case "bytecode":
      return `The estimated bytecode exceeds the Zen's ${limit}-byte limit by ${excess}. Remove pictures, other canvas parts or unused code.`;
    case "variables":
      return `The script needs ${excess} beyond the Zen's limit of ${limit}. Remove unused variables or shorten arrays.`;
    case "stack":
      return `The script needs ${excess} beyond the Zen's limit of ${limit}. Remove variables or reduce nested function calls.`;
    default:
      return part satisfies never;
  }
}

export function findOverBudgetReason(budget: Budget): string | null {
  const over = createBudgetLines(budget).filter((line) => line.remaining < 0);
  return over.length ? over.map(describeExcess).join(" ") : null;
}
