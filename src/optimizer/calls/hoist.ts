import { buildFacts } from "../analysis/build-facts.ts";
import { isUserTopLevel } from "../syntax/user-top-levels.ts";
import type { FunctionTopLevel } from "../syntax/user-top-levels.ts";
import { dropPositions, getShape } from "../expression/shape.ts";
import { foldExpression } from "../folding/fold.ts";
import { substituteParameters } from "./arguments.ts";
import {
  forEachExpression,
  mapExpressionTree,
  mapOuter,
  mapStatement,
} from "../../gpc/traverse.ts";
import { countNodes, visitExpression } from "../analysis/visit-expression.ts";
import { MACHINE_READS, PURE_BUILTINS } from "../analysis/builtins.ts";
import { NO_POSITION, createIdentifier } from "../syntax/create-nodes.ts";
import type { Facts } from "../analysis/facts.ts";
import type { Expression, TopLevel } from "../../gpc/ast.ts";

const MAXIMUM_TRIALS = 300;
const MAXIMUM_PARAMETERS = 8;
const UNSAFE_DIVISION_OPERATORS = new Set(["/", "%"]);
const PASSED_PREFIX = "passed_";

type TableAccess = "readable" | "unreadable";

const isSameTopLevels = (left: TopLevel[], right: TopLevel[]): boolean =>
  JSON.stringify(left, dropPositions) === JSON.stringify(right, dropPositions);

function isSteadyWithAccess(
  expression: Expression,
  written: Set<string>,
  facts: Facts,
  tables: TableAccess,
): boolean {
  const isSteadyChild = (child: Expression) => isSteadyWithAccess(child, written, facts, tables);
  switch (expression.kind) {
    case "index":
      return (
        tables === "readable" &&
        !written.has(expression.name) &&
        expression.index.every(isSteadyChild)
      );
    case "number":
    case "string":
      return true;
    case "identifier":
      return !written.has(expression.name);
    case "unary":
      return isSteadyChild(expression.expression);
    case "binary":
      return (
        (!UNSAFE_DIVISION_OPERATORS.has(expression.operator) ||
          (expression.right.kind === "number" && expression.right.value !== 0)) &&
        isSteadyChild(expression.left) &&
        isSteadyChild(expression.right)
      );
    case "conditional":
      return (
        isSteadyChild(expression.condition) &&
        isSteadyChild(expression.whenTrue) &&
        isSteadyChild(expression.whenFalse)
      );
    case "call": {
      if (!expression.argumentList.every(isSteadyChild)) return false;
      if (!facts.functions.has(expression.name))
        return PURE_BUILTINS.has(expression.name) && !MACHINE_READS.has(expression.name);
      return (
        facts.pureFunctions.has(expression.name) &&
        ![...(facts.functionReads.get(expression.name) ?? [])].some((name) => written.has(name))
      );
    }
    case "update":
    case "assign":
    case "sizeof":
    case "address":
      return false;
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

const isSteady = (expression: Expression, written: Set<string>, facts: Facts): boolean =>
  isSteadyWithAccess(expression, written, facts, "unreadable");

const isSteadyWithTables = (expression: Expression, written: Set<string>, facts: Facts): boolean =>
  isSteadyWithAccess(expression, written, facts, "readable");

function collectCandidates(
  target: FunctionTopLevel,
  written: Set<string>,
  facts: Facts,
): Expression[] {
  const parameters = new Set(target.parameters.map((parameter) => parameter.name));
  const found = new Map<string, { expression: Expression; count: number }>();
  const hasParameterUse = (expression: Expression) => {
    let isUsed = false;
    visitExpression(expression, {
      read: (name) => {
        if (parameters.has(name)) isUsed = true;
      },
    });
    return isUsed;
  };
  forEachExpression(target.body, (topLevel) =>
    mapExpressionTree(topLevel, (node) => {
      if (
        node.kind !== "identifier" &&
        node.kind !== "number" &&
        node.kind !== "string" &&
        hasParameterUse(node) &&
        isSteady(node, written, facts)
      ) {
        const key = getShape(node);
        const entry = found.get(key);
        if (entry) entry.count++;
        else found.set(key, { expression: node, count: 1 });
      }
      return node;
    }),
  );
  return [...found.values()]
    .sort(
      (left, right) =>
        Number(right.count > 1) - Number(left.count > 1) ||
        right.count * countNodes(right.expression) - left.count * countNodes(left.expression),
    )
    .map((entry) => entry.expression);
}

function expand(expression: Expression, values: Map<string, Expression> | undefined): Expression {
  if (!values) return expression;
  return mapOuter(expression, (node) => {
    const value = node.kind === "identifier" ? values.get(node.name) : undefined;
    return value ? expand(value, values) : undefined;
  });
}

function apply(
  topLevels: TopLevel[],
  target: FunctionTopLevel,
  value: Expression,
  name: string,
  facts: Facts,
  passedIn: Map<string, Map<string, Expression>>,
): TopLevel[] | undefined {
  const key = getShape(value);
  const callers: Expression[][] = [];
  for (const topLevel of topLevels)
    if (isUserTopLevel(topLevel))
      forEachExpression(topLevel.body, (expression) =>
        mapExpressionTree(expression, (node) => {
          if (node.kind === "call" && node.name === target.name) callers.push(node.argumentList);
          return node;
        }),
      );
  if (
    !callers.length ||
    callers.some(
      (argumentList) =>
        argumentList.length !== target.parameters.length ||
        !argumentList.every((argument) => isSteadyWithTables(argument, new Set(), facts)),
    )
  )
    return undefined;
  const computePassedValue = (argumentList: Expression[]) => {
    const given = new Map<string, Expression>();
    for (const [index, parameter] of target.parameters.entries()) {
      const argument = argumentList[index];
      if (argument) given.set(parameter.name, argument);
    }
    return foldExpression(substituteParameters(value, given), facts);
  };
  const addArgument = (expression: Expression, caller: string | undefined): Expression =>
    mapExpressionTree(expression, (node) => {
      if (node.kind !== "call" || node.name !== target.name) return node;
      const argument = computePassedValue(node.argumentList);
      const values = caller ? passedIn.get(caller) : undefined;
      const wanted = getShape(expand(argument, values));
      const known = values
        ? [...values].find(
            ([, passedValue]) => getShape(expand(passedValue, values)) === wanted,
          )?.[0]
        : undefined;
      return {
        ...node,
        argumentList: [...node.argumentList, known ? createIdentifier(known) : argument],
      };
    });
  const replaceValue = (expression: Expression): Expression =>
    mapOuter(expression, (node) => (getShape(node) === key ? createIdentifier(name) : undefined));
  const changed = topLevels.map((topLevel): TopLevel => {
    if (!isUserTopLevel(topLevel)) return topLevel;
    const caller = topLevel.kind === "function" ? topLevel.name : undefined;
    if (topLevel.kind === "function" && topLevel.name === target.name)
      return {
        ...topLevel,
        parameters: [...topLevel.parameters, { name, ...NO_POSITION }],
        body: topLevel.body.map((statement) =>
          mapStatement(statement, {
            mapExpression: (expression) => addArgument(replaceValue(expression), caller),
          }),
        ),
      };
    return {
      ...topLevel,
      body: topLevel.body.map((statement) =>
        mapStatement(statement, { mapExpression: (expression) => addArgument(expression, caller) }),
      ),
    };
  });
  return removeUnusedParameters(changed, target.name);
}

function removeUnusedParameters(topLevels: TopLevel[], functionName: string): TopLevel[] {
  const target = topLevels.find(
    (topLevel): topLevel is FunctionTopLevel =>
      topLevel.kind === "function" && topLevel.name === functionName,
  );
  if (!target) throw new Error(`Function ${functionName} is missing`);
  const read = new Set<string>();
  forEachExpression(target.body, (expression) =>
    visitExpression(expression, {
      read: (name) => read.add(name),
      write: (name) => read.add(name),
    }),
  );
  const shouldKeep = target.parameters.map((parameter) => read.has(parameter.name));
  if (shouldKeep.every(Boolean)) return topLevels;
  const dropArguments = (expression: Expression): Expression =>
    mapExpressionTree(expression, (node) =>
      node.kind === "call" && node.name === functionName
        ? { ...node, argumentList: node.argumentList.filter((_, index) => shouldKeep[index]) }
        : node,
    );
  return topLevels.map((topLevel): TopLevel => {
    if (!isUserTopLevel(topLevel)) return topLevel;
    const body = topLevel.body.map((statement) =>
      mapStatement(statement, { mapExpression: dropArguments }),
    );
    if (topLevel === target)
      return {
        ...target,
        parameters: target.parameters.filter((_, index) => shouldKeep[index]),
        body,
      };
    return { ...topLevel, body };
  });
}

function collectTakenNames(topLevels: TopLevel[]): Set<string> {
  const taken = new Set<string>();
  for (const topLevel of topLevels) {
    if ("name" in topLevel && typeof topLevel.name === "string") taken.add(topLevel.name);
    if (topLevel.kind === "variable")
      topLevel.declaration.items.forEach((item) => taken.add(item.name));
    if (topLevel.kind === "function")
      topLevel.parameters.forEach((parameter) => taken.add(parameter.name));
  }
  return taken;
}

export function hoistParameterValues(
  topLevels: TopLevel[],
  pinned: Set<string>,
  computeCost: (topLevels: TopLevel[]) => number,
): TopLevel[] {
  const taken = collectTakenNames(topLevels);
  let current = topLevels;
  let cost = computeCost(current);
  let fresh = 0;
  const createFreshName = () => {
    let name = `${PASSED_PREFIX}${fresh++}`;
    while (taken.has(name)) name = `${PASSED_PREFIX}${fresh++}`;
    taken.add(name);
    return name;
  };
  let trials = 0;
  const passedIn = new Map<string, Map<string, Expression>>();
  for (let hasImproved = true; hasImproved && trials < MAXIMUM_TRIALS;) {
    hasImproved = false;
    const names = current
      .filter(
        (topLevel): topLevel is FunctionTopLevel =>
          topLevel.kind === "function" && !pinned.has(topLevel.name),
      )
      .map((topLevel) => topLevel.name);
    for (const functionName of names) {
      for (let isKept = true; isKept && trials < MAXIMUM_TRIALS;) {
        isKept = false;
        const facts = buildFacts(current, new Map(), pinned);
        const target = current.find(
          (topLevel): topLevel is FunctionTopLevel =>
            topLevel.kind === "function" && topLevel.name === functionName,
        );
        if (!target) throw new Error(`Function ${functionName} is missing`);
        if (target.parameters.length >= MAXIMUM_PARAMETERS) break;
        for (const value of collectCandidates(
          target,
          new Set(facts.functionWrites.get(target.name) ?? []),
          facts,
        )) {
          if (trials++ >= MAXIMUM_TRIALS) break;
          const name = createFreshName();
          const trial = apply(current, target, value, name, facts, passedIn);
          if (!trial) continue;
          const trialCost = computeCost(trial);
          if (trialCost <= cost && !isSameTopLevels(trial, current)) {
            const values = passedIn.get(target.name) ?? new Map<string, Expression>();
            values.set(name, value);
            passedIn.set(target.name, values);
            current = trial;
            cost = trialCost;
            isKept = true;
            hasImproved = true;
            break;
          }
        }
      }
    }
  }
  return current;
}
