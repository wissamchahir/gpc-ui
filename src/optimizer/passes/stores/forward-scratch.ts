import { isUserTopLevel, mapUserBodies } from "../../syntax/user-top-levels.ts";
import { BARRIER_CALLS } from "../../analysis/builtins.ts";
import { collectCalleeSets, isBarrierCall } from "../../analysis/reads-and-writes.ts";
import { weighExpression } from "../../expression/weight.ts";
import { isPure } from "../../analysis/purity.ts";
import {
  forEachExpression,
  forEachStatement,
  hasExpression,
  listStatementExpressions,
  listStatements,
  mapExpressionTree,
  mapStatement,
} from "../../../gpc/traverse.ts";
import {
  hasCallMatching,
  hasEffectCall,
  hasMachineRead,
  hasRead,
  visitExpression,
} from "../../analysis/visit-expression.ts";
import { createBlock } from "../../syntax/create-nodes.ts";
import { getNestedLists, isScalarAssignment } from "../../syntax/statements.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

type RequiredFacts = Pick<
  Facts,
  | "constantVariables"
  | "functionReads"
  | "functionWrites"
  | "functions"
  | "pureFunctions"
  | "scalars"
>;

const INLINE_BASE_COST = 3;

const INLINE_READ_COST = 3;

type Tail = (name: string) => boolean;

type FirstUse = "read" | "write" | "none";

interface Context {
  facts: RequiredFacts;
  escaped: Set<string>;
  shared: Set<string>;
}

interface Segment {
  statements: Statement[];
  ownWritePosition: number | undefined;
}

interface SegmentUse {
  readCount: number;
  hasNestedWrites: boolean;
  hasCalls: boolean;
  hasEffects: boolean;
  isFreeWritten: boolean;
}

const hasFunctionOrBarrierCall = (expression: Expression, facts: RequiredFacts): boolean =>
  hasCallMatching(expression, (name) => facts.functions.has(name) || BARRIER_CALLS.has(name));

function markEscapedReads(
  expression: Expression,
  defined: Set<string>,
  escaped: Set<string>,
  facts: RequiredFacts,
): void {
  visitExpression(expression, {
    read: (name) => {
      if (facts.scalars.has(name) && !defined.has(name)) escaped.add(name);
    },
  });
}

function markEscapes(
  list: Statement[],
  outer: Set<string>,
  escaped: Set<string>,
  facts: RequiredFacts,
): void {
  const defined = new Set(outer);
  for (const statement of list) {
    listStatementExpressions(statement).forEach((expression) =>
      markEscapedReads(expression, defined, escaped, facts),
    );
    getNestedLists(statement).forEach((nestedList) =>
      markEscapes(nestedList, defined, escaped, facts),
    );
    if (isScalarAssignment(statement)) defined.add(statement.expression.target.name);
  }
}

function findEscapes(topLevels: TopLevel[], facts: RequiredFacts): Set<string> {
  const escaped = new Set<string>();
  for (const topLevel of topLevels)
    if (isUserTopLevel(topLevel)) markEscapes(topLevel.body, new Set(), escaped, facts);
  return escaped;
}

function findSharedScalars(topLevels: TopLevel[], facts: RequiredFacts): Set<string> {
  const ownerIndex = new Map<string, number>();
  const shared = new Set<string>();
  topLevels.forEach((topLevel, index) => {
    if (!isUserTopLevel(topLevel)) return;
    const recordTouch = (name: string) => {
      if (facts.scalars.has(name)) {
        if (ownerIndex.has(name) && ownerIndex.get(name) !== index) shared.add(name);
        ownerIndex.set(name, index);
      }
    };
    forEachExpression(topLevel.body, (expression) =>
      visitExpression(expression, { read: recordTouch, write: recordTouch }),
    );
  });
  return shared;
}

function isScratch(name: string, context: Context): boolean {
  return (
    context.facts.scalars.has(name) &&
    !context.escaped.has(name) &&
    !context.shared.has(name) &&
    !context.facts.constantVariables.has(name)
  );
}

function getFirstUse(statement: Statement, name: string): FirstUse {
  if (isScalarAssignment(statement) && statement.expression.target.name === name)
    return hasRead(statement.expression.value, name) ? "read" : "write";
  return hasExpression(statement, (expression) => hasRead(expression, name)) ? "read" : "none";
}

function canReadAfter(list: Statement[], index: number, name: string, tail: Tail): boolean {
  for (const statement of list.slice(index + 1)) {
    const firstUse = getFirstUse(statement, name);
    if (firstUse === "read") return true;
    if (firstUse === "write") return false;
  }
  return tail(name);
}

function isAssignmentTo(statement: Statement | undefined, name: string): boolean {
  return (
    statement !== undefined &&
    isScalarAssignment(statement) &&
    statement.expression.target.name === name
  );
}

function findSegment(current: Statement[], index: number, name: string): Segment {
  let segmentEnd = current.length;
  for (let position = index + 1; position < current.length; position++) {
    if (isAssignmentTo(current[position], name)) {
      segmentEnd = position;
      break;
    }
  }
  const statements = current.slice(index + 1, Math.min(segmentEnd + 1, current.length));
  return {
    statements,
    ownWritePosition: segmentEnd < current.length ? statements.length - 1 : undefined,
  };
}

function collectFreeNames(value: Expression): Set<string> {
  const free = new Set<string>();
  visitExpression(value, { read: (name) => free.add(name) });
  return free;
}

function measureSegment(
  segment: Segment,
  name: string,
  free: Set<string>,
  facts: RequiredFacts,
): SegmentUse {
  let readCount = 0,
    hasNestedWrites = false,
    hasCalls = false,
    hasEffects = false,
    isFreeWritten = false;
  segment.statements.forEach((child, position) => {
    const isOwn = position === segment.ownWritePosition;
    forEachStatement([child], (nestedStatement) =>
      listStatementExpressions(nestedStatement).forEach((expression) => {
        if (hasFunctionOrBarrierCall(expression, facts)) {
          const callee = collectCalleeSets(expression, facts);
          if (
            isBarrierCall(expression) ||
            callee.reads.has(name) ||
            callee.writes.has(name) ||
            [...free].some((read) => callee.writes.has(read))
          )
            hasCalls = true;
        }
        if (hasEffectCall(expression)) hasEffects = true;
        visitExpression(expression, {
          read: (variableName) => {
            if (variableName === name) readCount++;
          },
          write: (variableName) => {
            if (free.has(variableName)) isFreeWritten = true;
            if (variableName === name && !(isOwn && nestedStatement === child))
              hasNestedWrites = true;
          },
        });
      }),
    );
  });
  return { readCount, hasNestedWrites, hasCalls, hasEffects, isFreeWritten };
}

function inlineAssignment(
  current: Statement[],
  index: number,
  assignment: { name: string; value: Expression },
  context: Context,
): Statement[] | undefined {
  const { name, value } = assignment;
  const segment = findSegment(current, index, name);
  const use = measureSegment(segment, name, collectFreeNames(value), context.facts);
  if (use.hasNestedWrites || use.hasCalls || use.isFreeWritten) return undefined;
  if (hasMachineRead(value) && use.hasEffects && use.readCount > 0) return undefined;
  if (use.readCount === 0) return [...current.slice(0, index), ...current.slice(index + 1)];
  const size = weighExpression(value);
  if (
    use.readCount > 1 &&
    size * use.readCount > size + INLINE_BASE_COST + INLINE_READ_COST * use.readCount
  )
    return undefined;
  const replaceName = (expression: Expression) =>
    mapExpressionTree(expression, (node) =>
      node.kind === "identifier" && node.name === name ? value : node,
    );
  return [
    ...current.slice(0, index),
    ...current
      .slice(index + 1)
      .map((child, position) =>
        position < segment.statements.length
          ? mapStatement(child, { mapExpression: replaceName })
          : child,
      ),
  ];
}

function forwardInList(
  list: Statement[],
  ancestors: Set<string>,
  tail: Tail,
  context: Context,
): Statement[] {
  let current = list.slice();
  for (let index = 0; index < current.length; index++) {
    const statement = current[index];
    if (!statement || !isScalarAssignment(statement)) continue;
    const name = statement.expression.target.name;
    const value = statement.expression.value;
    if (!isScratch(name, context) || !isPure(value, context.facts)) continue;
    if (ancestors.has(name) && canReadAfter(current, current.length - 1, name, tail)) continue;
    const inlined = inlineAssignment(current, index, { name, value }, context);
    if (!inlined) continue;
    current = inlined;
    index--;
  }
  return current;
}

function processStatements(
  list: Statement[],
  ancestors: Set<string>,
  tail: Tail,
  context: Context,
): Statement[] {
  const current = forwardInList(list, ancestors, tail, context);
  const inner = new Set([
    ...ancestors,
    ...current.filter(isScalarAssignment).map((statement) => statement.expression.target.name),
  ]);
  return current.map((child, position) =>
    rebuildStatement(child, inner, (name) => canReadAfter(current, position, name, tail), context),
  );
}

function rebuildStatement(
  statement: Statement,
  ancestors: Set<string>,
  tail: Tail,
  context: Context,
): Statement {
  switch (statement.kind) {
    case "block":
      return { ...statement, body: processStatements(statement.body, ancestors, tail, context) };
    case "if":
      return {
        ...statement,
        then: createBlock(
          processStatements(listStatements(statement.then), ancestors, tail, context),
        ),
        otherwise: statement.otherwise
          ? createBlock(
              processStatements(listStatements(statement.otherwise), ancestors, tail, context),
            )
          : null,
      };
    case "while":
    case "do":
    case "for":
      return {
        ...statement,
        body: createBlock(
          processStatements(listStatements(statement.body), ancestors, () => true, context),
        ),
      };
    case "switch":
      return {
        ...statement,
        cases: statement.cases.map((switchCase) => ({
          ...switchCase,
          body: processStatements(switchCase.body, ancestors, tail, context),
        })),
      };
    case "break":
    case "continue":
    case "return":
    case "expression":
    case "declaration":
    case "empty":
      return statement;
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}

export function forwardScratch(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  const context: Context = {
    facts,
    escaped: findEscapes(topLevels, facts),
    shared: findSharedScalars(topLevels, facts),
  };
  return mapUserBodies(topLevels, (body) =>
    processStatements(body, new Set(), () => false, context),
  );
}
