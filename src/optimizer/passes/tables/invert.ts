import { mapChildExpressions } from "../../../gpc/traverse.ts";
import { mapTopLevels } from "../../syntax/user-top-levels.ts";
import { weighExpression } from "../../expression/weight.ts";
import { getSingleIndex } from "../../folding/fold.ts";
import type { ExpressionUse } from "../../folding/fold.ts";
import { isPure } from "../../analysis/purity.ts";
import { foldBinaryOperation } from "../../../gpc/integer/arithmetic.ts";
import { evaluateConstant } from "../../folding/constants.ts";
import { createBinary, createNumber } from "../../syntax/create-nodes.ts";
import { RELATIONAL_OPERATORS } from "../../expression/operators.ts";
import { NO_POSITION } from "../../syntax/create-nodes.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

type RequiredFacts = Pick<
  Facts,
  "arraySizes" | "arrays" | "functions" | "pureFunctions" | "scalars"
>;

const MAXIMUM_BIT_MASK_LAST_INDEX = 31;

const TABLE_TEST_OVERHEAD = 3;

const MINIMUM_VALUED_TABLE_LENGTH = 3;

const TABLE_BASE_COST = 3;

const TABLE_ENTRY_COST = 2;

type Mode = "cheap" | "count" | "apply";

type TableSide = "left" | "right";

interface Context {
  facts: RequiredFacts;
  mode: Mode;
  tally: Map<string, { uses: number; fixable: Map<Expression, number> }>;
  allowed: Set<string>;
}

function decideRelation(
  context: Context,
  table: Expression,
  wide: Expression | null,
  ownCost: number,
): Expression | null {
  if (!wide || table.kind !== "index") return null;
  if (context.mode === "count")
    context.tally.get(table.name)?.fixable.set(table, weighExpression(wide) - ownCost);
  return context.mode === "apply" && context.allowed.has(table.name) ? wide : null;
}

function buildRowsTest(
  rows: number[],
  values: number[],
  tableIndex: Expression,
): Expression | null {
  const createComparison = (comparison: string, value: number): Expression =>
    createBinary(comparison, tableIndex, createNumber(value));
  const last = values.length - 1;
  const [firstRow] = rows;
  const lastRow = rows[rows.length - 1];
  if (firstRow === undefined || lastRow === undefined) return createNumber(0);
  if (rows.length === last + 1) return createNumber(1);
  if (rows.length === 1) return createComparison("==", firstRow);
  if (rows.length === last) {
    const missingRow = [...values.keys()].find((row) => !rows.includes(row));
    if (missingRow !== undefined) return createComparison("!=", missingRow);
  }
  const isContiguous = rows.every((row, position) => row === firstRow + position);
  if (isContiguous && lastRow === last) return createComparison(">=", firstRow);
  if (isContiguous && firstRow === 0) return createComparison("<=", lastRow);
  if (isContiguous && tableIndex.kind === "identifier")
    return createBinary("&&", createComparison(">=", firstRow), createComparison("<=", lastRow));
  return null;
}

function buildMaskTest(rows: number[], tableIndex: Expression): Expression {
  const [firstRow, secondRow] = rows;
  if (
    rows.length === 2 &&
    tableIndex.kind === "identifier" &&
    firstRow !== undefined &&
    secondRow !== undefined
  )
    return createBinary(
      "||",
      createBinary("==", tableIndex, createNumber(firstRow)),
      createBinary("==", tableIndex, createNumber(secondRow)),
    );
  const mask = rows.reduce((bits, row) => bits | (1 << row), 0);
  return createBinary("&", createBinary(">>", createNumber(mask), tableIndex), createNumber(1));
}

function findPureTableRead(context: Context, table: Expression) {
  const tableIndex = getSingleIndex(table);
  if (table.kind !== "index" || !tableIndex || !isPure(tableIndex, context.facts)) return null;
  const array = context.facts.arrays.get(table.name);
  return array ? { tableIndex, array } : null;
}

function buildRelationTest(
  context: Context,
  table: Expression,
  operator: string,
  other: number,
  side: TableSide,
): Expression | null {
  const read = findPureTableRead(context, table);
  if (!read || read.array.values.length < 2) return null;
  const { tableIndex, array } = read;
  const rows = array.values.flatMap((value, row) =>
    foldBinaryOperation(operator, side === "left" ? value : other, side === "left" ? other : value)
      ? [row]
      : [],
  );
  const exact = buildRowsTest(rows, array.values, tableIndex);
  if (exact) return exact;
  if (context.mode === "cheap" || array.values.length - 1 >= MAXIMUM_BIT_MASK_LAST_INDEX)
    return null;
  return decideRelation(
    context,
    table,
    buildMaskTest(rows, tableIndex),
    weighExpression(table) + TABLE_TEST_OVERHEAD,
  );
}

function buildValuedTable(context: Context, table: Expression): Expression | null {
  if (context.mode === "cheap") return null;
  const read = findPureTableRead(context, table);
  if (!read || read.array.values.length < MINIMUM_VALUED_TABLE_LENGTH) return null;
  const { tableIndex, array } = read;
  const counts = new Map<number, number>();
  array.values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const [mostCommon] = [...counts].sort((left, right) => right[1] - left[1]);
  if (!mostCommon) return null;
  const [common] = mostCommon;
  const oddRows = array.values.flatMap((value, row) => (value === common ? [] : [row]));
  const [oddRow] = oddRows;
  const oddValue = oddRow === undefined ? undefined : array.values[oddRow];
  if (oddRows.length !== 1 || oddRow === undefined || oddValue === undefined) return null;
  const wide: Expression = {
    kind: "conditional",
    condition: createBinary("==", tableIndex, createNumber(oddRow)),
    whenTrue: createNumber(oddValue),
    whenFalse: createNumber(common),
    ...NO_POSITION,
  };
  return decideRelation(context, table, wide, weighExpression(table));
}

function rewriteBinary(context: Context, expression: Expression & { kind: "binary" }): Expression {
  const isInner = expression.operator === "&&" || expression.operator === "||";
  const operandUse: ExpressionUse = isInner ? "condition" : "value";
  const left = rewriteNode(context, expression.left, operandUse),
    right = rewriteNode(context, expression.right, operandUse);
  if (RELATIONAL_OPERATORS.has(expression.operator)) {
    const rightValue = evaluateConstant(right, context.facts),
      leftValue = evaluateConstant(left, context.facts);
    const found =
      rightValue !== undefined
        ? buildRelationTest(context, left, expression.operator, rightValue, "left")
        : leftValue !== undefined
          ? buildRelationTest(context, right, expression.operator, leftValue, "right")
          : null;
    if (found) return found;
  }
  return { ...expression, left, right };
}

function rewriteIndex(
  context: Context,
  expression: Expression & { kind: "index" },
  use: ExpressionUse,
): Expression {
  const inner = mapChildExpressions(expression, (node) => rewriteNode(context, node, "value"));
  if (context.mode === "count" && context.facts.arrays.has(expression.name)) {
    const entry = context.tally.get(expression.name) ?? { uses: 0, fixable: new Map() };
    entry.uses++;
    context.tally.set(expression.name, entry);
  }
  const tested = use === "condition" ? buildRelationTest(context, inner, "!=", 0, "left") : null;
  return tested ?? buildValuedTable(context, inner) ?? inner;
}

function rewriteNode(context: Context, expression: Expression, use: ExpressionUse): Expression {
  switch (expression.kind) {
    case "binary":
      return rewriteBinary(context, expression);
    case "unary":
      return {
        ...expression,
        expression: rewriteNode(
          context,
          expression.expression,
          expression.operator === "!" ? "condition" : "value",
        ),
      };
    case "conditional":
      return {
        ...expression,
        condition: rewriteNode(context, expression.condition, "condition"),
        whenTrue: rewriteNode(context, expression.whenTrue, "value"),
        whenFalse: rewriteNode(context, expression.whenFalse, "value"),
      };
    case "index":
      return rewriteIndex(context, expression, use);
    case "number":
    case "string":
    case "identifier":
    case "sizeof":
      return expression;
    case "call":
    case "assign":
    case "update":
    case "address":
      return mapChildExpressions(expression, (node) => rewriteNode(context, node, "value"));
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

function runMode(input: TopLevel[], context: Context): TopLevel[] {
  return mapTopLevels(
    input,
    (expression) => rewriteNode(context, expression, "value"),
    (expression) => rewriteNode(context, expression, "condition"),
  );
}

export function invertTables(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  const tally: Context["tally"] = new Map();
  const cheap = runMode(topLevels, { facts, mode: "cheap", tally, allowed: new Set() });
  runMode(cheap, { facts, mode: "count", tally, allowed: new Set() });
  const allowed = new Set(
    [...tally]
      .filter(
        ([name, entry]) =>
          entry.uses === entry.fixable.size &&
          [...entry.fixable.values()].reduce((sum, extra) => sum + extra, 0) <
            TABLE_BASE_COST + (facts.arrays.get(name)?.values.length ?? 0) * TABLE_ENTRY_COST,
      )
      .map(([name]) => name),
  );
  return allowed.size ? runMode(cheap, { facts, mode: "apply", tally, allowed }) : cheap;
}
