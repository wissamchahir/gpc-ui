import { mapUserBodies } from "../../syntax/user-top-levels.ts";
import { collectCalleeSets, collectReads, collectWrites } from "../../analysis/reads-and-writes.ts";
import { getShape } from "../../expression/shape.ts";
import { isEqualityOperator } from "../../expression/operators.ts";
import { isPure } from "../../analysis/purity.ts";
import { forEachStatement, listStatements, mapChildStatements } from "../../../gpc/traverse.ts";
import { createBlock, isNumber } from "../../syntax/create-nodes.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

type RequiredFacts = Pick<
  Facts,
  "functionReads" | "functionWrites" | "functions" | "pureFunctions" | "valueSets"
>;

type IfStatement = Extract<Statement, { kind: "if" }>;

interface Truth {
  base: Expression;
  isNegated: boolean;
}

function getTruth(expression: Expression, facts: RequiredFacts): Truth {
  if (expression.kind === "unary" && expression.operator === "!") {
    const inner = getTruth(expression.expression, facts);
    return { base: inner.base, isNegated: !inner.isNegated };
  }
  if (
    expression.kind === "binary" &&
    isEqualityOperator(expression.operator) &&
    expression.left.kind === "identifier" &&
    isNumber(expression.right)
  ) {
    const values = facts.valueSets.get(expression.left.name);
    const isEqual = expression.operator === "==";
    const compared = expression.right.value;
    if (compared === 0) return { base: expression.left, isNegated: isEqual };
    if (values && [...values].every((value) => value === 0 || value === compared))
      return { base: expression.left, isNegated: !isEqual };
  }
  return { base: expression, isNegated: false };
}

function getInnerIf(statement: IfStatement): IfStatement | undefined {
  if (statement.otherwise) return undefined;
  const body = listStatements(statement.then);
  const [only] = body;
  return body.length === 1 && only?.kind === "if" && !only.otherwise ? only : undefined;
}

function joinStatements(left: Statement | null, right: Statement | null): Statement | null {
  return left || right ? createBlock([...listStatements(left), ...listStatements(right)]) : null;
}

function forEachExpressionOf(statement: Statement, visit: (expression: Expression) => void): void {
  switch (statement.kind) {
    case "if":
    case "while":
    case "do":
      visit(statement.condition);
      break;
    case "for":
      statement.initializers.forEach(visit);
      if (statement.condition) visit(statement.condition);
      statement.step.forEach(visit);
      break;
    case "switch":
      visit(statement.expression);
      break;
    case "return":
      if (statement.value) visit(statement.value);
      break;
    case "expression":
      visit(statement.expression);
      break;
    case "block":
    case "break":
    case "continue":
    case "declaration":
    case "empty":
      break;
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}

function collectBranchWrites(branches: Statement[], facts: RequiredFacts): Set<string> {
  const writes = new Set<string>();
  forEachStatement(branches, (inner) =>
    forEachExpressionOf(inner, (expression) => {
      collectWrites(expression).forEach((name) => writes.add(name));
      collectCalleeSets(expression, facts).writes.forEach((name) => writes.add(name));
    }),
  );
  return writes;
}

function isConditionKept(
  condition: Expression,
  branches: Statement[],
  facts: RequiredFacts,
): boolean {
  const writes = collectBranchWrites(branches, facts);
  return ![...collectReads(condition, facts)].some((name) => writes.has(name));
}

function mergeSameCondition(
  last: Statement,
  statement: Statement,
  facts: RequiredFacts,
): Statement | undefined {
  if (last.kind !== "if" || statement.kind !== "if") return undefined;
  const lastTruth = getTruth(last.condition, facts);
  const nextTruth = getTruth(statement.condition, facts);
  if (
    !isPure(statement.condition, facts) ||
    !isPure(last.condition, facts) ||
    getShape(lastTruth.base) !== getShape(nextTruth.base) ||
    !isConditionKept(
      statement.condition,
      [last.then, ...(last.otherwise ? [last.otherwise] : [])],
      facts,
    )
  )
    return undefined;
  const isFlipped = lastTruth.isNegated !== nextTruth.isNegated;
  const whenTrue = isFlipped ? statement.otherwise : statement.then;
  const whenFalse = isFlipped ? statement.then : statement.otherwise;
  const otherwise = joinStatements(last.otherwise, whenFalse);
  return {
    ...last,
    then: joinStatements(last.then, whenTrue) ?? createBlock([]),
    otherwise: otherwise && listStatements(otherwise).length ? otherwise : null,
  };
}

function mergeNestedCondition(
  last: Statement,
  statement: Statement,
  facts: RequiredFacts,
): Statement | undefined {
  if (last.kind !== "if" || statement.kind !== "if") return undefined;
  const before = getInnerIf(last);
  const after = getInnerIf(statement);
  if (
    !before ||
    !after ||
    !isPure(before.condition, facts) ||
    getShape(before.condition) !== getShape(after.condition) ||
    !isConditionKept(before.condition, [before.then], facts)
  )
    return undefined;
  return {
    ...before,
    then: createBlock([
      { ...last, then: before.then },
      { ...statement, then: after.then },
    ]),
  };
}

function mergeList(list: Statement[], facts: RequiredFacts): Statement[] {
  const output: Statement[] = [];
  for (const original of list) {
    const statement = mergeStatement(original, facts);
    const last = output[output.length - 1];
    const merged = last
      ? (mergeSameCondition(last, statement, facts) ?? mergeNestedCondition(last, statement, facts))
      : undefined;
    if (merged) output[output.length - 1] = merged;
    else output.push(statement);
  }
  return output;
}

function mergeStatement(statement: Statement, facts: RequiredFacts): Statement {
  return mapChildStatements(
    statement,
    (child) => mergeStatement(child, facts),
    (list) => mergeList(list, facts),
  );
}

export function mergeAdjacentIfs(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  return mapUserBodies(topLevels, (body) => mergeList(body, facts));
}
