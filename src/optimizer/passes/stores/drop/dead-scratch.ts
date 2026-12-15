import { isUserTopLevel, mapUserBodies } from "../../../syntax/user-top-levels.ts";
import type { UserTopLevel } from "../../../syntax/user-top-levels.ts";
import { isPure } from "../../../analysis/purity.ts";
import { isScalarAssignment, isScalarAssignmentExpression } from "../../../syntax/statements.ts";
import { forEachExpression } from "../../../../gpc/traverse.ts";
import { visitExpression } from "../../../analysis/visit-expression.ts";
import type { Facts } from "../../../analysis/facts.ts";
import type { Expression, Statement, TopLevel } from "../../../../gpc/ast.ts";

type RequiredFacts = Pick<
  Facts,
  "functionReads" | "functionWrites" | "functions" | "pureFunctions" | "scalars"
>;

const MAXIMUM_LIVENESS_ROUNDS = 20;

type StatementOf<Kind extends Statement["kind"]> = Extract<Statement, { kind: Kind }>;

interface Analysis {
  facts: RequiredFacts;
  globals: Set<string>;
  writers: Map<string, Set<string>>;
  liveAtEntry: Map<string, Set<string>>;
  escaping: Set<string>;
}

interface Context {
  analysis: Analysis;
  parameters: Set<string>;
  onBreak: Set<string>;
  onContinue: Set<string>;
  rewrite: Set<string> | null;
}

interface StatementResult {
  live: Set<string>;
  statement: Statement;
}

const unionSets = (...sets: Set<string>[]) => new Set(sets.flatMap((target) => [...target]));

const isSameSet = (left: Set<string>, right: Set<string>) =>
  left.size === right.size && [...left].every((name) => right.has(name));

function collectGlobalReads(expression: Expression, context: Context): Set<string> {
  const { globals, liveAtEntry } = context.analysis;
  const names = new Set<string>();
  visitExpression(expression, {
    read: (name) => {
      if (globals.has(name) && !context.parameters.has(name)) names.add(name);
    },
    call: (callee) => liveAtEntry.get(callee)?.forEach((name) => names.add(name)),
  });
  return names;
}

function collectCalls(expression: Expression): Set<string> {
  const names = new Set<string>();
  visitExpression(expression, { call: (callee) => names.add(callee) });
  return names;
}

function processExpression(
  expression: Expression,
  after: Set<string>,
  context: Context,
): Set<string> {
  const reads = collectGlobalReads(expression, context);
  const calls = collectCalls(expression);
  for (const [variable, writerNames] of context.analysis.writers)
    if (
      [...calls].some((callee) => writerNames.has(callee)) &&
      (after.has(variable) || reads.has(variable))
    )
      context.analysis.escaping.add(variable);
  const live = new Set(after);
  if (isScalarAssignmentExpression(expression) && !context.parameters.has(expression.target.name))
    live.delete(expression.target.name);
  reads.forEach((name) => live.add(name));
  return live;
}

function processExpressionsBackward(
  expressions: Expression[],
  after: Set<string>,
  context: Context,
): Set<string> {
  return expressions.reduceRight(
    (live, expression) => processExpression(expression, live, context),
    after,
  );
}

function isDeadStore(statement: Statement, live: Set<string>, context: Context): boolean {
  if (!context.rewrite || !isScalarAssignment(statement)) return false;
  const { target, value } = statement.expression;
  return (
    context.rewrite.has(target.name) &&
    !context.parameters.has(target.name) &&
    !live.has(target.name) &&
    isPure(value, context.analysis.facts)
  );
}

function processList(
  body: Statement[],
  after: Set<string>,
  context: Context,
): { live: Set<string>; body: Statement[] } {
  let live = after;
  const output: Statement[] = [];
  for (const statement of [...body].reverse()) {
    if (isDeadStore(statement, live, context)) continue;
    const result = processStatement(statement, live, context);
    live = result.live;
    output.unshift(result.statement);
  }
  return { live, body: output };
}

const createScanLoopContext = (
  context: Context,
  onBreak: Set<string>,
  onContinue: Set<string>,
): Context => ({ ...context, onBreak, onContinue, rewrite: null });

const createRewriteLoopContext = (
  context: Context,
  onBreak: Set<string>,
  onContinue: Set<string>,
): Context => ({ ...context, onBreak, onContinue });

function processLoop(
  createHead: (bodyLive: Set<string>) => Set<string>,
  body: Statement,
  after: Set<string>,
  context: Context,
  step: Expression[] = [],
): { headLive: Set<string>; body: Statement } {
  let headLive = new Set(after);
  for (let round = 0; round < MAXIMUM_LIVENESS_ROUNDS; round++) {
    const stepLive = processExpressionsBackward(step, headLive, context);
    const inner = processStatement(body, stepLive, createScanLoopContext(context, after, stepLive));
    const next = createHead(inner.live);
    if (isSameSet(next, headLive)) break;
    headLive = next;
  }
  const stepLive = processExpressionsBackward(step, headLive, context);
  const inner = processStatement(
    body,
    stepLive,
    createRewriteLoopContext(context, after, stepLive),
  );
  return { headLive, body: inner.statement };
}

function processIf(
  statement: StatementOf<"if">,
  after: Set<string>,
  context: Context,
): StatementResult {
  const then = processStatement(statement.then, after, context);
  const otherwise = statement.otherwise
    ? processStatement(statement.otherwise, after, context)
    : null;
  return {
    live: processExpression(
      statement.condition,
      unionSets(then.live, otherwise ? otherwise.live : after),
      context,
    ),
    statement: {
      ...statement,
      then: then.statement,
      otherwise: otherwise ? otherwise.statement : null,
    },
  };
}

function processWhile(
  statement: StatementOf<"while">,
  after: Set<string>,
  context: Context,
): StatementResult {
  const result = processLoop(
    (bodyLive) => processExpression(statement.condition, unionSets(after, bodyLive), context),
    statement.body,
    after,
    context,
  );
  return { live: result.headLive, statement: { ...statement, body: result.body } };
}

function processDo(
  statement: StatementOf<"do">,
  after: Set<string>,
  context: Context,
): StatementResult {
  let tail = processExpression(statement.condition, after, context);
  let inner = processStatement(statement.body, tail, createScanLoopContext(context, after, tail));
  for (let round = 0; round < MAXIMUM_LIVENESS_ROUNDS; round++) {
    const next = processExpression(statement.condition, unionSets(after, inner.live), context);
    if (isSameSet(next, tail)) break;
    tail = next;
    inner = processStatement(statement.body, tail, createScanLoopContext(context, after, tail));
  }
  inner = processStatement(statement.body, tail, createRewriteLoopContext(context, after, tail));
  return { live: inner.live, statement: { ...statement, body: inner.statement } };
}

function processFor(
  statement: StatementOf<"for">,
  after: Set<string>,
  context: Context,
): StatementResult {
  const result = processLoop(
    (bodyLive) =>
      statement.condition
        ? processExpression(statement.condition, unionSets(after, bodyLive), context)
        : bodyLive,
    statement.body,
    after,
    context,
    statement.step,
  );
  const live = processExpressionsBackward(statement.initializers, result.headLive, context);
  return { live, statement: { ...statement, body: result.body } };
}

function processSwitch(
  statement: StatementOf<"switch">,
  after: Set<string>,
  context: Context,
): StatementResult {
  let next = after;
  const cases = [...statement.cases]
    .reverse()
    .map((switchCase) => {
      const result = processList(switchCase.body, next, { ...context, onBreak: after });
      next = result.live;
      return { ...switchCase, body: result.body };
    })
    .reverse();
  const live = unionSets(
    after,
    ...statement.cases.map(
      (switchCase) =>
        processList(switchCase.body, after, { ...context, onBreak: after, rewrite: null }).live,
    ),
    next,
  );
  return {
    live: processExpression(statement.expression, live, context),
    statement: { ...statement, cases },
  };
}

function processStatement(
  statement: Statement,
  after: Set<string>,
  context: Context,
): StatementResult {
  switch (statement.kind) {
    case "block": {
      const result = processList(statement.body, after, context);
      return { live: result.live, statement: { ...statement, body: result.body } };
    }
    case "expression":
      return { live: processExpression(statement.expression, after, context), statement };
    case "if":
      return processIf(statement, after, context);
    case "while":
      return processWhile(statement, after, context);
    case "do":
      return processDo(statement, after, context);
    case "for":
      return processFor(statement, after, context);
    case "switch":
      return processSwitch(statement, after, context);
    case "break":
      return { live: context.onBreak, statement };
    case "continue":
      return { live: context.onContinue, statement };
    case "return":
      return {
        live: statement.value ? processExpression(statement.value, new Set(), context) : new Set(),
        statement,
      };
    case "declaration":
    case "empty":
      return { live: after, statement };
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}

function createContext(
  analysis: Analysis,
  code: UserTopLevel,
  rewrite: Set<string> | null,
): Context {
  return {
    analysis,
    parameters: new Set(
      code.kind === "function" ? code.parameters.map((parameter) => parameter.name) : [],
    ),
    onBreak: new Set(),
    onContinue: new Set(),
    rewrite,
  };
}

function collectWriters(facts: RequiredFacts, globals: Set<string>): Map<string, Set<string>> {
  const writers = new Map<string, Set<string>>();
  for (const [name, written] of facts.functionWrites)
    for (const variable of written)
      if (globals.has(variable))
        writers.set(variable, (writers.get(variable) ?? new Set()).add(name));
  return writers;
}

function computeEntryLiveness(codeTopLevels: UserTopLevel[], analysis: Analysis): void {
  for (let round = 0; round < MAXIMUM_LIVENESS_ROUNDS; round++) {
    let isChanged = false;
    for (const code of codeTopLevels) {
      if (code.kind !== "function") continue;
      const live = processList(code.body, new Set(), createContext(analysis, code, null)).live;
      const previous = analysis.liveAtEntry.get(code.name);
      if (!previous || !isSameSet(previous, live)) {
        analysis.liveAtEntry.set(code.name, live);
        isChanged = true;
      }
    }
    if (!isChanged) break;
  }
}

function collectComboNames(
  codeTopLevels: UserTopLevel[],
  facts: RequiredFacts,
  carried: Set<string>,
): void {
  for (const code of codeTopLevels) {
    if (code.kind !== "combo") continue;
    forEachExpression(code.body, (expression) =>
      visitExpression(expression, {
        read: (name) => carried.add(name),
        write: (name) => carried.add(name),
        call: (callee) => {
          facts.functionReads.get(callee)?.forEach((name) => carried.add(name));
          facts.functionWrites.get(callee)?.forEach((name) => carried.add(name));
        },
      }),
    );
  }
}

export function dropDeadScratchStores(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  const globals = new Set(facts.scalars.keys());
  const analysis: Analysis = {
    facts,
    globals,
    writers: collectWriters(facts, globals),
    liveAtEntry: new Map(),
    escaping: new Set(),
  };
  const codeTopLevels = topLevels.filter(isUserTopLevel);
  computeEntryLiveness(codeTopLevels, analysis);
  const carried = new Set(analysis.escaping);
  for (const code of codeTopLevels)
    processList(code.body, new Set(), createContext(analysis, code, null)).live.forEach((name) =>
      carried.add(name),
    );
  analysis.escaping.forEach((name) => carried.add(name));
  collectComboNames(codeTopLevels, facts, carried);
  const scratch = new Set([...globals].filter((name) => !carried.has(name)));
  if (scratch.size === 0) return topLevels;
  return mapUserBodies(
    topLevels,
    (body, topLevel) =>
      processList(body, new Set(), createContext(analysis, topLevel, scratch)).body,
  );
}
