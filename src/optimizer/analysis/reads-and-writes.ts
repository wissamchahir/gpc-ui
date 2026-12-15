import { BARRIER_CALLS } from "./builtins.ts";
import type { Facts } from "./facts.ts";
import { isPure, isPureCallee } from "./purity.ts";
import { forEachStatement, listStatementExpressions } from "../../gpc/traverse.ts";
import { hasCallMatching, visitExpression } from "./visit-expression.ts";
import type { Expression, Statement } from "../../gpc/ast.ts";

export function collectWrites(expression: Expression): Set<string> {
  const writes = new Set<string>();
  visitExpression(expression, { write: (name) => writes.add(name) });
  return writes;
}

export function isBarrierCall(expression: Expression): boolean {
  return hasCallMatching(expression, (name) => BARRIER_CALLS.has(name));
}

export function collectCalleeSets(
  expression: Expression,
  facts: Pick<Facts, "functionReads" | "functionWrites">,
): { writes: Set<string>; reads: Set<string> } {
  const writes = new Set<string>();
  const reads = new Set<string>();
  visitExpression(expression, {
    call: (name) => {
      facts.functionWrites.get(name)?.forEach((variableName) => writes.add(variableName));
      facts.functionReads.get(name)?.forEach((variableName) => reads.add(variableName));
    },
  });
  return { writes, reads };
}

export function isDroppable(
  expression: Expression,
  facts: Pick<Facts, "functions" | "pureFunctions">,
): boolean {
  if (isPure(expression, facts)) return true;
  let isValid = true;
  visitExpression(expression, {
    write: () => {
      isValid = false;
    },
    call: (name) => {
      if (!isPureCallee(name, facts)) isValid = false;
    },
  });
  return isValid;
}

export function collectStatementWrites(
  statement: Statement,
  facts: Pick<Facts, "functionReads" | "functionWrites">,
): { names: Set<string>; hasBarrierCall: boolean } {
  const names = new Set<string>();
  let hasBarrierCall = false;
  forEachStatement([statement], (child) =>
    listStatementExpressions(child).forEach((expression) => {
      collectWrites(expression).forEach((name) => names.add(name));
      collectCalleeSets(expression, facts).writes.forEach((name) => names.add(name));
      if (isBarrierCall(expression)) hasBarrierCall = true;
    }),
  );
  return { names, hasBarrierCall };
}

export function collectReads(
  expression: Expression,
  facts: Pick<Facts, "functionReads">,
): Set<string> {
  const names = new Set<string>();
  visitExpression(expression, {
    read: (name) => names.add(name),
    call: (callee) => facts.functionReads.get(callee)?.forEach((name) => names.add(name)),
  });
  return names;
}

export function collectBodyWrites(
  statements: Statement[],
  facts: Pick<Facts, "functionReads" | "functionWrites">,
): { names: Set<string>; hasBarrierCall: boolean } {
  const names = new Set<string>();
  let hasBarrierCall = false;
  for (const statement of statements) {
    const written = collectStatementWrites(statement, facts);
    written.names.forEach((name) => names.add(name));
    if (written.hasBarrierCall) hasBarrierCall = true;
  }
  return { names, hasBarrierCall };
}
