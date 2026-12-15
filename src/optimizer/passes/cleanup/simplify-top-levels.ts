import { isUserTopLevel } from "../../syntax/user-top-levels.ts";
import { RANDOM_BUILTIN } from "../../analysis/builtins.ts";
import { getSignature } from "../../calls/sites.ts";
import { collectBounds, getCountingLoop } from "../../analysis/counting-loops.ts";
import {
  collectCalleeSets,
  collectStatementWrites,
  isBarrierCall,
  isDroppable,
} from "../../analysis/reads-and-writes.ts";
import { getShape } from "../../expression/shape.ts";
import { negateCondition } from "../../folding/fold.ts";
import { isPure } from "../../analysis/purity.ts";
import {
  forEachExpression,
  listStatementExpressions,
  listStatements,
  mapExpressionTree,
  mapStatement,
} from "../../../gpc/traverse.ts";
import { hasRead, visitExpression } from "../../analysis/visit-expression.ts";
import { evaluateConstant } from "../../folding/constants.ts";
import {
  createBinary,
  createBlock,
  createExpressionStatement,
  createIdentifier,
  createNumber,
  isNumber,
  NO_POSITION,
} from "../../syntax/create-nodes.ts";
import { countParameterUses, substituteParameters } from "../../calls/arguments.ts";
import { findBuiltinSignature } from "../../../gpc/builtins.ts";
import { getNestedLists, isScalarAssignment } from "../../syntax/statements.ts";
import { foldAll } from "../folding/all-expressions.ts";
import type { Facts, FoldingFacts } from "../../analysis/facts.ts";
import { RELATIONAL_OPERATORS } from "../../expression/operators.ts";
import { SINGLE_ITERATION } from "../../pipeline/options.ts";
import type { IterationLimit } from "../../pipeline/options.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

type RequiredFacts = FoldingFacts & Pick<Facts, "functionReads" | "functionWrites" | "pinned">;

function hasLoopControl(statements: Statement[]): boolean {
  let isFound = false;
  const visitStatements = (list: Statement[]) => {
    for (const statement of list) {
      if (statement.kind === "break" || statement.kind === "continue") isFound = true;
      else if (statement.kind === "block") visitStatements(statement.body);
      else if (statement.kind === "if") {
        visitStatements(listStatements(statement.then));
        visitStatements(listStatements(statement.otherwise));
      } else if (statement.kind === "switch")
        statement.cases.forEach((switchCase) => visitStatements(switchCase.body));
    }
  };
  visitStatements(statements);
  return isFound;
}

function unrollLoop(
  statement: Statement & { kind: "for" },
  facts: RequiredFacts,
  canTry: IterationLimit,
  loopOnly: Set<string>,
): Statement[] | undefined {
  const loop = getCountingLoop(statement);
  if (!loop || !statement.condition) return undefined;
  const { name, start } = loop;
  const limits = collectBounds(statement.condition, name);
  if (!limits) return undefined;
  const iterations = Math.max(0, Math.min(...limits) - start);
  if (!canTry(iterations)) return undefined;
  const bodyList = listStatements(statement.body);
  let isVariableWritten = false;
  forEachExpression(bodyList, (expression) =>
    visitExpression(expression, {
      write: (variableName) => {
        if (variableName === name) isVariableWritten = true;
      },
    }),
  );
  let hasCalls = false;
  let isReadByCallee = false;
  forEachExpression(bodyList, (expression) => {
    if (isBarrierCall(expression)) hasCalls = true;
    const sets = collectCalleeSets(expression, facts);
    if (sets.writes.has(name)) hasCalls = true;
    if (sets.reads.has(name)) isReadByCallee = true;
  });
  if (isVariableWritten || hasCalls || hasLoopControl(bodyList)) return undefined;
  const createAssignment = (value: number): Statement =>
    createExpressionStatement({
      kind: "assign",
      operator: "=",
      target: createIdentifier(name),
      value: createNumber(value),
      ...NO_POSITION,
    });
  const finalValue = loopOnly.has(name) ? [] : [createAssignment(start + iterations)];
  if (iterations === 0) return loopOnly.has(name) ? [] : [createAssignment(start)];
  const copies = Array.from({ length: iterations }, (_, index) => [
    ...(isReadByCallee ? [createAssignment(start + index)] : []),
    ...bodyList.map((child) =>
      mapStatement(child, {
        mapExpression: (expression) =>
          mapExpressionTree(expression, (node) =>
            node.kind === "identifier" && node.name === name ? createNumber(start + index) : node,
          ),
      }),
    ),
  ]);
  return [...copies.flat(), ...finalValue];
}

function collectAllEffects(expressions: Expression[], facts: RequiredFacts): Statement[] | null {
  const output: Statement[] = [];
  for (const node of expressions) {
    const effects = collectEffectStatements(node, facts);
    if (!effects) return null;
    output.push(...effects);
  }
  return output;
}

function collectCallEffects(
  expression: Extract<Expression, { kind: "call" }>,
  facts: RequiredFacts,
): Statement[] | null {
  if (facts.functions.has(expression.name)) return [createExpressionStatement(expression)];
  const signature = findBuiltinSignature(expression.name);
  if (!signature || expression.name === RANDOM_BUILTIN) return null;
  return signature.hasReturnValue
    ? collectAllEffects(expression.argumentList, facts)
    : [createExpressionStatement(expression)];
}

function collectBinaryEffects(
  expression: Extract<Expression, { kind: "binary" }>,
  facts: RequiredFacts,
): Statement[] | null {
  if (expression.operator !== "&&" && expression.operator !== "||")
    return collectAllEffects([expression.left, expression.right], facts);
  const right = collectEffectStatements(expression.right, facts),
    left = collectEffectStatements(expression.left, facts);
  if (!right || !left) return null;
  if (!right.length) return left;
  const guard =
    expression.operator === "&&" ? expression.left : negateCondition(expression.left, facts);
  return [
    {
      kind: "if",
      condition: guard,
      then: createBlock(right),
      otherwise: null,
      ...NO_POSITION,
    },
  ];
}

function collectConditionalEffects(
  expression: Extract<Expression, { kind: "conditional" }>,
  facts: RequiredFacts,
): Statement[] | null {
  const whenTrueEffects = collectEffectStatements(expression.whenTrue, facts),
    whenFalseEffects = collectEffectStatements(expression.whenFalse, facts);
  if (!whenTrueEffects || !whenFalseEffects) return null;
  if (!whenTrueEffects.length && !whenFalseEffects.length)
    return collectEffectStatements(expression.condition, facts);
  return [
    {
      kind: "if",
      condition: expression.condition,
      then: createBlock(whenTrueEffects),
      otherwise: whenFalseEffects.length ? createBlock(whenFalseEffects) : null,
      ...NO_POSITION,
    },
  ];
}

function collectEffectStatements(expression: Expression, facts: RequiredFacts): Statement[] | null {
  if (isPure(expression, facts)) return [];
  switch (expression.kind) {
    case "assign":
    case "update":
      return [createExpressionStatement(expression)];
    case "call":
      return collectCallEffects(expression, facts);
    case "unary":
      return collectEffectStatements(expression.expression, facts);
    case "index":
      return collectAllEffects(expression.index, facts);
    case "binary":
      return collectBinaryEffects(expression, facts);
    case "conditional":
      return collectConditionalEffects(expression, facts);
    case "number":
    case "string":
    case "identifier":
    case "sizeof":
    case "address":
      return null;
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

function findLoopOnlyVariables(topLevels: TopLevel[], facts: RequiredFacts): Set<string> {
  const names = new Set<string>(facts.scalars.keys());
  const checkReads = (expression: Expression, covered: Set<string>) =>
    visitExpression(expression, {
      read: (name) => {
        if (names.has(name) && !covered.has(name)) names.delete(name);
      },
    });
  const visitStatements = (list: Statement[], initialized: Set<string>) => {
    for (const statement of list) {
      if (statement.kind === "for") {
        const ownInitialized = new Set(initialized);
        for (const expression of statement.initializers)
          if (
            expression.kind === "assign" &&
            expression.operator === "=" &&
            expression.target.kind === "identifier"
          )
            ownInitialized.add(expression.target.name);
        statement.initializers.forEach((expression) => {
          if (expression.kind === "assign" && expression.target.kind === "identifier")
            checkReads(expression.value, initialized);
        });
        if (statement.condition) checkReads(statement.condition, ownInitialized);
        statement.step.forEach((expression) => checkReads(expression, ownInitialized));
        visitStatements(listStatements(statement.body), ownInitialized);
        continue;
      }
      listStatementExpressions(statement).forEach((expression) =>
        checkReads(expression, initialized),
      );
      for (const nested of getNestedLists(statement)) visitStatements(nested, initialized);
    }
  };
  for (const topLevel of topLevels)
    if (isUserTopLevel(topLevel)) visitStatements(topLevel.body, new Set());
  return names;
}

function mergeZeroOr(list: Statement[]): Statement[] {
  const output: Statement[] = [];
  for (const statement of list) {
    const previous = output[output.length - 1];
    if (
      previous &&
      isScalarAssignment(previous) &&
      isScalarAssignment(statement) &&
      previous.expression.target.name === statement.expression.target.name
    ) {
      const name = previous.expression.target.name;
      const value = statement.expression.value;
      if (
        isNumber(previous.expression.value) &&
        previous.expression.value.value === 0 &&
        value.kind === "binary" &&
        value.operator === "|" &&
        value.left.kind === "identifier" &&
        value.left.name === name
      ) {
        if (!hasRead(value.right, name)) {
          output[output.length - 1] = {
            ...statement,
            expression: { ...statement.expression, value: value.right },
          };
          continue;
        }
      }
    }
    output.push(statement);
  }
  return output;
}

const LOGICAL_OPERATORS: ReadonlySet<string> = new Set([...RELATIONAL_OPERATORS, "&&", "||"]);

const isLogicalExpression = (expression: Expression) =>
  (expression.kind === "unary" && expression.operator === "!") ||
  (expression.kind === "binary" && LOGICAL_OPERATORS.has(expression.operator));

type IfStatement = Extract<Statement, { kind: "if" }>;

type CallExpression = Extract<Expression, { kind: "call" }>;

function readSoleCall(statements: Statement[]): CallExpression | undefined {
  const [only] = statements;
  return statements.length === 1 && only?.kind === "expression" && only.expression.kind === "call"
    ? only.expression
    : undefined;
}

function findSoleDifference(left: CallExpression, right: CallExpression): number | undefined {
  const differing = left.argumentList.flatMap((argument, index) =>
    getShape(argument) === getShape(right.argumentList[index]) ? [] : [index],
  );
  const [position] = differing;
  return differing.length === 1 ? position : undefined;
}

function mergeFlagCall(
  condition: Expression,
  then: Statement[],
  elseStatements: Statement[],
  facts: RequiredFacts,
): Statement | undefined {
  const thenCall = readSoleCall(then);
  const elseCall = readSoleCall(elseStatements);
  if (!thenCall || !elseCall) return undefined;
  if (
    thenCall.name !== elseCall.name ||
    thenCall.argumentList.length !== elseCall.argumentList.length ||
    facts.functions.has(thenCall.name)
  )
    return undefined;
  if (!isPure(condition, facts)) return undefined;
  const position = findSoleDifference(thenCall, elseCall);
  if (position === undefined) return undefined;
  const thenArgument = thenCall.argumentList[position];
  const elseArgument = elseCall.argumentList[position];
  if (!thenArgument || !elseArgument) return undefined;
  const thenValue = evaluateConstant(thenArgument, facts);
  const elseValue = evaluateConstant(elseArgument, facts);
  const createFlagCall = (flag: Expression) =>
    createExpressionStatement({
      ...thenCall,
      argumentList: thenCall.argumentList.map((argument, index) =>
        index === position ? flag : argument,
      ),
    });
  if (thenValue === 1 && elseValue === 0)
    return createFlagCall(
      isLogicalExpression(condition) ? condition : createBinary("!=", condition, createNumber(0)),
    );
  if (thenValue === 0 && elseValue === 1) return createFlagCall(negateCondition(condition, facts));
  return undefined;
}

export function simplifyTopLevels(
  topLevels: TopLevel[],
  facts: RequiredFacts,
  canTry: IterationLimit,
  known?: Set<string>,
): TopLevel[] {
  const loopOnly = known ?? findLoopOnlyVariables(topLevels, facts);
  const isEmptyFunction = (name: string) => {
    const callee = facts.functions.get(name);
    return !!callee && callee.body.length === 0;
  };
  const noOps = new Map<string, boolean>();
  const isNoOpWith = (name: string, argumentList: Expression[]): boolean => {
    const callee = facts.functions.get(name);
    if (
      !callee ||
      facts.pinned.has(name) ||
      argumentList.length !== callee.parameters.length ||
      !argumentList.some(isNumber)
    )
      return false;
    const key = `${name}(${getSignature(argumentList)})`;
    const cachedResult = noOps.get(key);
    if (cachedResult !== undefined) return cachedResult;
    noOps.set(key, false);
    const fixedArguments = new Map<string, Expression>();
    callee.parameters.forEach((parameter, index) => {
      const argument = argumentList[index];
      if (argument && isNumber(argument)) fixedArguments.set(parameter.name, argument);
    });
    if (
      callee.parameters.some(
        (parameter) => countParameterUses(callee.body, parameter.name).writes > 0,
      )
    )
      return false;
    const probe: TopLevel = {
      kind: "function",
      name,
      parameters: [],
      body: callee.body.map((statement) =>
        mapStatement(statement, {
          mapExpression: (expression) => substituteParameters(expression, fixedArguments),
        }),
      ),
      ...NO_POSITION,
    };
    const [after] = simplifyTopLevels(
      foldAll([probe], facts),
      facts,
      (iterations) => iterations <= SINGLE_ITERATION,
      loopOnly,
    );
    const isNoOp = after !== undefined && isUserTopLevel(after) && after.body.length === 0;
    noOps.set(key, isNoOp);
    return isNoOp;
  };
  const processList = (statements: Statement[]): Statement[] => {
    const output: Statement[] = [];
    for (const statement of statements) {
      const processedStatements = processStatement(statement);
      output.push(...processedStatements);
      if (
        processedStatements.some(
          (child) => child.kind === "return" || child.kind === "break" || child.kind === "continue",
        )
      )
        break;
    }
    return mergeZeroOr(output);
  };
  const processExpressionStatement = (
    statement: Extract<Statement, { kind: "expression" }>,
  ): Statement[] => {
    if (isPure(statement.expression, facts)) return [];
    if (
      isScalarAssignment(statement) &&
      loopOnly.has(statement.expression.target.name) &&
      isPure(statement.expression.value, facts)
    )
      return [];
    if (
      isScalarAssignment(statement) &&
      statement.expression.value.kind === "identifier" &&
      statement.expression.value.name === statement.expression.target.name
    )
      return [];
    if (
      statement.expression.kind === "call" &&
      (isEmptyFunction(statement.expression.name) ||
        isNoOpWith(statement.expression.name, statement.expression.argumentList)) &&
      statement.expression.argumentList.every((argument) => isDroppable(argument, facts))
    )
      return [];
    if (
      statement.expression.kind !== "assign" &&
      statement.expression.kind !== "update" &&
      statement.expression.kind !== "call"
    )
      return isDroppable(statement.expression, facts)
        ? []
        : (collectEffectStatements(statement.expression, facts) ?? [statement]);
    return [statement];
  };
  const hoistRepeatedCondition = (statement: IfStatement, then: Statement[]): void => {
    if (!isPure(statement.condition, facts)) return;
    const reads = new Set<string>();
    visitExpression(statement.condition, { read: (name) => reads.add(name) });
    const conditionShape = getShape(statement.condition);
    for (const [position, inner] of then.entries()) {
      if (inner.kind === "if" && getShape(inner.condition) === conditionShape) {
        then.splice(position, 1, ...listStatements(inner.then));
        break;
      }
      const writes = collectStatementWrites(inner, facts);
      if (writes.hasBarrierCall || [...writes.names].some((name) => reads.has(name))) break;
    }
  };
  const processIf = (statement: IfStatement): Statement[] => {
    const conditionValue = evaluateConstant(statement.condition, facts);
    if (conditionValue !== undefined)
      return processList(
        listStatements(conditionValue !== 0 ? statement.then : statement.otherwise),
      );
    const then = processList(listStatements(statement.then)),
      elseStatements = processList(listStatements(statement.otherwise));
    hoistRepeatedCondition(statement, then);
    if (!then.length && !elseStatements.length)
      return (
        collectEffectStatements(statement.condition, facts) ?? [
          { ...statement, then: createBlock([]), otherwise: null },
        ]
      );
    if (!then.length)
      return [
        {
          ...statement,
          condition: negateCondition(statement.condition, facts),
          then: createBlock(elseStatements),
          otherwise: null,
        },
      ];
    const merged = mergeFlagCall(statement.condition, then, elseStatements, facts);
    if (merged) return [merged];
    return [
      {
        ...statement,
        then: createBlock(then),
        otherwise: elseStatements.length ? createBlock(elseStatements) : null,
      },
    ];
  };
  const processFor = (statement: Extract<Statement, { kind: "for" }>): Statement[] => {
    if (statement.condition && evaluateConstant(statement.condition, facts) === 0)
      return statement.initializers
        .filter(
          (expression) =>
            !(
              expression.kind === "assign" &&
              expression.target.kind === "identifier" &&
              loopOnly.has(expression.target.name)
            ),
        )
        .map(createExpressionStatement);
    const body = createBlock(processList(listStatements(statement.body)));
    const loop = { ...statement, body };
    const unrolled = unrollLoop(loop, facts, canTry, loopOnly);
    return unrolled ? processList(unrolled) : [loop];
  };
  const processStatement = (statement: Statement): Statement[] => {
    switch (statement.kind) {
      case "empty":
      case "declaration":
        return [];
      case "block":
        return processList(statement.body);
      case "expression":
        return processExpressionStatement(statement);
      case "if":
        return processIf(statement);
      case "while": {
        const conditionValue = evaluateConstant(statement.condition, facts);
        if (conditionValue === 0) return [];
        return [{ ...statement, body: createBlock(processList(listStatements(statement.body))) }];
      }
      case "do":
        return [{ ...statement, body: createBlock(processList(listStatements(statement.body))) }];
      case "for":
        return processFor(statement);
      case "switch":
        return [
          {
            ...statement,
            cases: statement.cases.map((switchCase) => ({
              ...switchCase,
              body: processList(switchCase.body),
            })),
          },
        ];
      case "break":
      case "continue":
      case "return":
        return [statement];
      default: {
        const unreachable: never = statement;
        return unreachable;
      }
    }
  };
  return topLevels.map((topLevel): TopLevel => {
    if (!isUserTopLevel(topLevel)) return topLevel;
    const body = processList(topLevel.body);
    if (topLevel.kind !== "init") return { ...topLevel, body };
    const written = new Set<string>();
    const kept = body.filter((statement) => {
      if (isScalarAssignment(statement)) {
        const name = statement.expression.target.name;
        const value = evaluateConstant(statement.expression.value, facts);
        const isRedundant =
          !written.has(name) && value !== undefined && facts.scalars.get(name) === value;
        written.add(name);
        return !isRedundant;
      }
      forEachExpression([statement], (expression) =>
        visitExpression(expression, { write: (name) => written.add(name) }),
      );
      return true;
    });
    return { ...topLevel, body: kept };
  });
}
