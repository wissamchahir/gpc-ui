import { isUserTopLevel, mapUserBodies } from "../../syntax/user-top-levels.ts";
import { collectBounds } from "../../analysis/counting-loops.ts";
import {
  collectCalleeSets,
  collectBodyWrites,
  isDroppable,
} from "../../analysis/reads-and-writes.ts";
import { weighExpression } from "../../expression/weight.ts";
import { foldExpression } from "../../folding/fold.ts";
import {
  forEachExpression,
  forEachStatement,
  hasExpression,
  listStatementExpressions,
  listStatements,
  mapChildStatements,
  mapExpressionTree,
  mapStatement,
} from "../../../gpc/traverse.ts";
import {
  hasEffectCall,
  hasMachineRead,
  hasRead,
  visitExpression,
} from "../../analysis/visit-expression.ts";
import { PURE_BUILTINS } from "../../analysis/builtins.ts";
import { isNumber } from "../../syntax/create-nodes.ts";
import { countParameterUses, isSelfCalling, substituteParameters } from "../../calls/arguments.ts";
import { NO_POSITION } from "../../syntax/create-nodes.ts";
import { isAdditiveOperator } from "../../expression/operators.ts";
import { SINGLE_ITERATION } from "../../pipeline/options.ts";
import { findReachableFunctions } from "../../calls/reachability.ts";
import { getNestedLists, isScalarAssignmentExpression } from "../../syntax/statements.ts";
import type { Facts, FoldingFacts } from "../../analysis/facts.ts";
import type { NameLookup, PassReport, IterationLimit } from "../../pipeline/options.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

type RequiredFacts = FoldingFacts & Pick<Facts, "functionReads" | "functionWrites" | "pinned">;

const INLINE_ONCE_LIMIT = 8;

const CALL_COST = 5;

const SINGLE_SITE = 1;

const INLINE_COST_ALLOWANCE = 2;

interface Inlining {
  facts: RequiredFacts;
  live: Set<string>;
  callCounts: Map<string, number>;
  force: NameLookup;
  report: PassReport | undefined;
  reach: InlineReach;
}

interface BodyEffects {
  facts: RequiredFacts;
  body: Statement[];
  writtenNames: Set<string>;
  hasBarrierCall: boolean;
  hasEffects: boolean;
  repeatedReadBudget: number | undefined;
}

function getIterationCount(statement: Statement & { kind: "for" }, canTry: IterationLimit): number {
  const [initializer] = statement.initializers;
  if (
    statement.initializers.length !== 1 ||
    !statement.condition ||
    !initializer ||
    !isScalarAssignmentExpression(initializer) ||
    !isNumber(initializer.value)
  )
    return SINGLE_ITERATION;
  const limits = collectBounds(statement.condition, initializer.target.name);
  if (!limits) return SINGLE_ITERATION;
  const iterations = Math.max(0, Math.min(...limits) - initializer.value.value);
  return iterations >= 1 && canTry(iterations) ? iterations : SINGLE_ITERATION;
}

function hasWriteOf(expression: Expression, names: Set<string>, facts: RequiredFacts): boolean {
  let isFound = false;
  visitExpression(expression, {
    write: (writtenName) => {
      if (names.has(writtenName)) isFound = true;
    },
    call: (calleeName) => {
      if (
        facts.functions.has(calleeName)
          ? [...(facts.functionWrites.get(calleeName) ?? [])].some((writtenName) =>
              names.has(writtenName),
            )
          : !PURE_BUILTINS.has(calleeName)
      )
        isFound = true;
    },
  });
  return isFound;
}

function hasReadBeforeWrite(
  body: Statement[],
  parameter: string,
  names: Set<string>,
  facts: RequiredFacts,
): boolean {
  const hasParameterRead = (expression: Expression) => hasRead(expression, parameter);
  const hasNameWrite = (expression: Expression) => hasWriteOf(expression, names, facts);
  let isWritten = false;
  const visitStatements = (list: Statement[]): boolean => {
    for (const statement of list) {
      if (statement.kind === "block") {
        if (!visitStatements(statement.body)) return false;
        continue;
      }
      if (statement.kind === "if") {
        if (hasParameterRead(statement.condition) && isWritten) return false;
        if (hasNameWrite(statement.condition)) isWritten = true;
        const isStart = isWritten;
        if (!visitStatements(listStatements(statement.then))) return false;
        const isWrittenAfterThen = isWritten;
        isWritten = isStart;
        if (statement.otherwise && !visitStatements(listStatements(statement.otherwise)))
          return false;
        isWritten = isWritten || isWrittenAfterThen;
        continue;
      }
      const hasAnyWrite = hasExpression(statement, hasNameWrite);
      if (hasExpression(statement, hasParameterRead) && (isWritten || hasAnyWrite)) return false;
      if (hasAnyWrite) isWritten = true;
    }
    return true;
  };
  return visitStatements(body);
}

function countCallsIn(
  list: Statement[],
  weight: number,
  callCounts: Map<string, number>,
  canTry: IterationLimit,
): void {
  for (const statement of list) {
    listStatementExpressions(statement).forEach((expression) =>
      visitExpression(expression, {
        call: (name) => callCounts.set(name, (callCounts.get(name) ?? 0) + weight),
      }),
    );
    const inner = statement.kind === "for" ? weight * getIterationCount(statement, canTry) : weight;
    for (const nested of getNestedLists(statement)) countCallsIn(nested, inner, callCounts, canTry);
  }
}

function countCalls(
  topLevels: TopLevel[],
  live: Set<string>,
  canTry: IterationLimit,
): Map<string, number> {
  const callCounts = new Map<string, number>();
  for (const topLevel of topLevels)
    if (isUserTopLevel(topLevel) && (topLevel.kind !== "function" || live.has(topLevel.name)))
      countCallsIn(topLevel.body, SINGLE_ITERATION, callCounts, canTry);
  return callCounts;
}

function hasReturn(statements: Statement[]): boolean {
  let isFound = false;
  forEachStatement(statements, (statement) => {
    if (statement.kind === "return") isFound = true;
  });
  return isFound;
}

function isOffset(argument: Expression): boolean {
  return (
    argument.kind === "binary" &&
    isAdditiveOperator(argument.operator) &&
    ((argument.left.kind === "identifier" && isNumber(argument.right)) ||
      (argument.operator === "+" &&
        isNumber(argument.left) &&
        argument.right.kind === "identifier"))
  );
}

function isArgumentSafe(
  argument: Expression,
  parameterName: string,
  reads: number,
  effects: BodyEffects,
): boolean {
  const { facts, body, writtenNames, hasBarrierCall, hasEffects, repeatedReadBudget } = effects;
  if (!isDroppable(argument, facts) || hasBarrierCall) return false;
  if (hasEffects && hasMachineRead(argument)) return false;
  let hasClash = false;
  const argumentReads = new Set<string>();
  visitExpression(argument, {
    read: (variableName) => {
      argumentReads.add(variableName);
      if (writtenNames.has(variableName)) hasClash = true;
    },
  });
  const calleeReads = collectCalleeSets(argument, facts).reads;
  calleeReads.forEach((variableName) => {
    argumentReads.add(variableName);
    if (writtenNames.has(variableName)) hasClash = true;
  });
  if (
    hasClash &&
    (calleeReads.size > 0 || !hasReadBeforeWrite(body, parameterName, argumentReads, facts))
  )
    return false;
  return !(
    reads > 1 &&
    argument.kind !== "identifier" &&
    !isOffset(argument) &&
    !(argument.kind === "index" && argument.index.every(isNumber)) &&
    !(
      repeatedReadBudget !== undefined &&
      weighExpression(argument) * (reads - 1) <= repeatedReadBudget
    )
  );
}

function bindParameters(
  facts: RequiredFacts,
  name: string,
  argumentList: Expression[],
  body: Statement[],
  repeatedReadBudget?: number,
): Map<string, Expression> | undefined {
  const callee = facts.functions.get(name);
  if (!callee || argumentList.length !== callee.parameters.length) return undefined;
  const { names: writtenNames, hasBarrierCall } = collectBodyWrites(body, facts);
  let hasEffects = false;
  forEachExpression(body, (expression) => {
    if (hasEffectCall(expression)) hasEffects = true;
  });
  const effects: BodyEffects = {
    facts,
    body,
    writtenNames,
    hasBarrierCall,
    hasEffects,
    repeatedReadBudget,
  };
  const replacements = new Map<string, Expression>();
  for (let index = 0; index < argumentList.length; index++) {
    const parameter = callee.parameters[index];
    const argument = argumentList[index];
    if (!parameter || !argument) return undefined;
    const parameterName = parameter.name;
    const { reads, writes } = countParameterUses(body, parameterName);
    if (writes) return undefined;
    if (!isNumber(argument) && !isArgumentSafe(argument, parameterName, reads, effects))
      return undefined;
    replacements.set(parameterName, argument);
  }
  return replacements;
}

function getExpressionBody(name: string, facts: RequiredFacts): Expression | undefined {
  const callee = facts.functions.get(name);
  const only = callee?.body[0];
  return callee?.body.length === 1 &&
    only?.kind === "return" &&
    only.value &&
    isDroppable(only.value, facts)
    ? only.value
    : undefined;
}

function isInlinable(name: string, context: Inlining): boolean {
  const { facts, live } = context;
  return (
    facts.functions.has(name) &&
    live.has(name) &&
    !facts.pinned.has(name) &&
    !isSelfCalling(facts.functions.get(name)?.body ?? [], name)
  );
}

function inlineExpressionCall(expression: Expression, context: Inlining): Expression {
  const { facts, callCounts, force, report } = context;
  if (expression.kind !== "call" || !isInlinable(expression.name, context)) return expression;
  const whole = getExpressionBody(expression.name, facts);
  if (!whole) return expression;
  const fixed = new Map<string, Expression>();
  facts.functions.get(expression.name)?.parameters.forEach((parameter, index) => {
    const argument = expression.argumentList[index];
    if (argument && isNumber(argument)) fixed.set(parameter.name, argument);
  });
  const substituted = foldExpression(substituteParameters(whole, fixed), facts);
  const replacements = bindParameters(facts, expression.name, expression.argumentList, [
    { kind: "return", value: substituted, ...NO_POSITION },
  ]);
  if (!replacements) return expression;
  const inlined = foldExpression(substituteParameters(substituted, replacements), facts);
  const callCost =
    CALL_COST + expression.argumentList.reduce((total, node) => total + weighExpression(node), 0);
  const sites = callCounts.get(expression.name) ?? SINGLE_SITE;
  if (
    sites === SINGLE_SITE ||
    force.has(expression.name) ||
    sites * weighExpression(inlined) <=
      sites * callCost + weighExpression(substituted) + INLINE_COST_ALLOWANCE
  )
    return inlined;
  report?.declined?.add(expression.name);
  return expression;
}

function inlineStatementCall(statement: Statement, context: Inlining): Statement {
  if (statement.kind !== "expression" || statement.expression.kind !== "call") return statement;
  const { facts, callCounts, force, report, reach } = context;
  const name = statement.expression.name;
  const callee = facts.functions.get(name);
  if (reach === "expressions" || !callee || !isInlinable(name, context)) return statement;
  if (hasReturn(callee.body)) return statement;
  if (callCounts.get(name) !== SINGLE_SITE && !force.has(name)) {
    report?.declined?.add(name);
    return statement;
  }
  const replacements = bindParameters(
    facts,
    name,
    statement.expression.argumentList,
    callee.body,
    INLINE_ONCE_LIMIT,
  );
  if (!replacements) return statement;
  return {
    kind: "block",
    body: callee.body.map((child) =>
      mapStatement(child, {
        mapExpression: (expression) => substituteParameters(expression, replacements),
      }),
    ),
    ...NO_POSITION,
  };
}

function inlineStatementCalls(statement: Statement, context: Inlining): Statement {
  const inlinedStatements = inlineStatementCall(statement, context);
  if (inlinedStatements !== statement) return inlinedStatements;
  const inlineChild = (child: Statement) => inlineStatementCalls(child, context);
  return mapChildStatements(statement, inlineChild, (list) => list.map(inlineChild));
}

function inlineStatement(statement: Statement, context: Inlining): Statement {
  const mapped = mapStatement(statement, {
    mapExpression: (expression) =>
      mapExpressionTree(expression, (node) => inlineExpressionCall(node, context)),
  });
  return inlineStatementCalls(mapped, context);
}

type InlineReach = "expressions" | "statements";

export function inlineCalls(
  topLevels: TopLevel[],
  facts: RequiredFacts,
  canTry: IterationLimit,
  reach: InlineReach,
  force: NameLookup,
  report?: PassReport,
): TopLevel[] {
  const live = findReachableFunctions(topLevels, facts);
  const context: Inlining = {
    facts,
    live,
    callCounts: countCalls(topLevels, live, canTry),
    force,
    report,
    reach,
  };
  return mapUserBodies(topLevels, (body) =>
    body.map((statement) => inlineStatement(statement, context)),
  );
}
