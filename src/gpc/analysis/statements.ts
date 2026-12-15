import { ANALYSIS_CODES } from "./codes.ts";
import type {
  Expression,
  FunctionParameter,
  Position,
  Statement,
  SwitchCase,
  TopLevel,
} from "../ast.ts";
import { hasConstant } from "../../simulator/device/constants.ts";
import { getFunctionOwner, getComboOwner } from "./call-graph.ts";
import { createContext, findParameters } from "./context.ts";
import type { Context } from "./context.ts";
import type { ConstantEvaluator } from "./evaluate-constant.ts";
import type { ExpressionChecker } from "./expressions.ts";
import type { Reporter } from "./report.ts";
import { describeSymbol } from "./symbols.ts";
import type { Symbols } from "./symbols.ts";

const FILE_START: Position = { line: 1, column: 1 };

const isJump = (statement: Statement): boolean =>
  statement.kind === "break" || statement.kind === "continue" || statement.kind === "return";

function hasBreakOrReturn(statement: Statement, depth: number): boolean {
  switch (statement.kind) {
    case "break":
      return depth === 0;
    case "return":
      return true;
    case "block":
      return statement.body.some((child) => hasBreakOrReturn(child, depth));
    case "if":
      return (
        hasBreakOrReturn(statement.then, depth) ||
        (statement.otherwise ? hasBreakOrReturn(statement.otherwise, depth) : false)
      );
    case "while":
    case "do":
    case "for":
      return hasBreakOrReturn(statement.body, depth + 1);
    case "switch":
      return statement.cases.some((switchCase) =>
        switchCase.body.some((child) => hasBreakOrReturn(child, depth + 1)),
      );
    case "continue":
    case "expression":
    case "declaration":
    case "empty":
      break;
    default:
      statement satisfies never;
  }
  return false;
}

export function checkBodies(
  topLevels: readonly TopLevel[],
  { dataSymbols, declarationLines, functions, combos }: Symbols,
  { checkExpression, checkCall }: ExpressionChecker,
  { evaluateConstant }: ConstantEvaluator,
  { reportError, reportWarning }: Reporter,
): ReadonlyMap<SwitchCase, number> {
  const caseValues = new Map<SwitchCase, number>();

  function checkCondition(condition: Expression, context: Context): void {
    if (condition.kind === "assign" && !condition.isParenthesized)
      reportWarning(
        ANALYSIS_CODES.assignmentInCondition,
        "Assignment in condition — did you mean '==' instead of '='?",
        condition,
      );
    checkExpression(condition, context, "read");
  }

  function checkStatements(list: Statement[], context: Context): void {
    let isDead = false;
    let hasWarned = false;
    for (const statement of list) {
      if (isDead && !hasWarned && statement.kind !== "empty") {
        reportWarning(ANALYSIS_CODES.unreachableCode, "Unreachable code detected", statement);
        hasWarned = true;
      }
      checkStatement(statement, context);
      if (isJump(statement)) isDead = true;
    }
  }

  function createNestedContext(context: Context, patch: Partial<Context> = {}): Context {
    return { ...context, isComboRoot: false, ...patch };
  }

  function checkExpressionStatement(
    statement: Extract<Statement, { kind: "expression" }>,
    context: Context,
  ): void {
    const expression = statement.expression;
    if (expression.kind === "call") checkCall(expression, context, "statement");
    else if (expression.kind === "assign" || expression.kind === "update")
      checkExpression(expression, context, "read");
    else if (expression.kind === "conditional") {
      reportError(
        ANALYSIS_CODES.unusedConditionalResult,
        "Conditional expression result is not used",
        expression,
      );
      checkExpression(expression, context, "read");
    } else {
      reportError(ANALYSIS_CODES.ineffectiveExpression, "Expression has no effect", expression);
      checkExpression(expression, context, "read");
    }
  }

  function checkIf(statement: Extract<Statement, { kind: "if" }>, context: Context): void {
    checkCondition(statement.condition, context);
    const value = evaluateConstant(statement.condition, findParameters(context));
    if (value !== undefined)
      reportWarning(
        value === 0 ? ANALYSIS_CODES.alwaysFalseCondition : ANALYSIS_CODES.alwaysTrueCondition,
        value === 0 ? "Condition is always false" : "Condition is always true",
        statement.condition,
      );
    checkStatement(statement.then, createNestedContext(context));
    if (statement.otherwise) checkStatement(statement.otherwise, createNestedContext(context));
  }

  function checkWhile(
    statement: Extract<Statement, { kind: "while" | "do" }>,
    context: Context,
  ): void {
    checkCondition(statement.condition, context);
    const value = evaluateConstant(statement.condition, findParameters(context));
    checkStatement(
      statement.body,
      createNestedContext(context, { loopDepth: context.loopDepth + 1 }),
    );
    if (value !== undefined && value !== 0 && !hasBreakOrReturn(statement.body, 0)) {
      const code =
        statement.kind === "do" ? ANALYSIS_CODES.endlessDoLoop : ANALYSIS_CODES.endlessWhileLoop;
      reportError(
        code,
        `Never-ending ${statement.kind === "do" ? "do-while" : "while"} loop: condition is always true and body has no break or return`,
        statement,
      );
    } else if (statement.kind === "while" && value === 0)
      reportWarning(
        ANALYSIS_CODES.alwaysFalseCondition,
        "Condition is always false; loop body will never execute",
        statement.condition,
      );
  }

  function checkFor(statement: Extract<Statement, { kind: "for" }>, context: Context): void {
    for (const expression of statement.initializers) checkSimpleExpression(expression, context);
    if (statement.condition) checkCondition(statement.condition, context);
    for (const expression of statement.step) checkSimpleExpression(expression, context);
    checkStatement(
      statement.body,
      createNestedContext(context, { loopDepth: context.loopDepth + 1 }),
    );
    const value = statement.condition
      ? evaluateConstant(statement.condition, findParameters(context))
      : 1;
    if (value !== undefined && value !== 0 && !hasBreakOrReturn(statement.body, 0))
      reportError(
        ANALYSIS_CODES.endlessForLoop,
        "Never-ending for loop: condition is always true and body has no break or return",
        statement,
      );
  }

  function checkCaseValue(
    switchCase: SwitchCase,
    caseExpression: Expression,
    seen: Set<number>,
    context: Context,
  ): void {
    checkExpression(caseExpression, context, "read");
    const value = evaluateConstant(caseExpression, findParameters(context));
    if (value === undefined)
      reportError(
        ANALYSIS_CODES.nonconstantCase,
        "Case value must be a compile-time constant",
        switchCase,
      );
    else if (seen.has(value))
      reportError(ANALYSIS_CODES.duplicateCase, `Duplicate case value '${value}'`, switchCase);
    else {
      seen.add(value);
      caseValues.set(switchCase, value);
    }
  }

  function checkSwitch(statement: Extract<Statement, { kind: "switch" }>, context: Context): void {
    checkExpression(statement.expression, context, "read");
    if (statement.cases.length === 0)
      reportWarning(
        ANALYSIS_CODES.emptySwitch,
        "Switch statement has no cases and has no effect",
        statement,
      );
    const seen = new Set<number>();
    statement.cases.forEach((switchCase, index) => {
      if (switchCase.value) checkCaseValue(switchCase, switchCase.value, seen, context);
      checkStatements(
        switchCase.body,
        createNestedContext(context, { switchDepth: context.switchDepth + 1 }),
      );
      const last = switchCase.body.at(-1);
      const isEnding = last !== undefined && isJump(last);
      if (!isEnding && index < statement.cases.length - 1)
        reportWarning(
          ANALYSIS_CODES.caseFallsThrough,
          "Switch case falls through to the next case without break or return",
          switchCase,
        );
    });
  }

  function checkReturn(statement: Extract<Statement, { kind: "return" }>, context: Context): void {
    if (!context.functionEntry) {
      reportError(
        ANALYSIS_CODES.returnOutsideFunction,
        "Cannot use 'return' outside of a function",
        statement,
      );
      if (statement.value) checkExpression(statement.value, context, "read");
      return;
    }
    if (statement.value) {
      context.functionEntry.hasReturnValue = true;
      checkExpression(statement.value, context, "read");
    } else context.functionEntry.hasVoidReturn = true;
  }

  function checkStatement(statement: Statement, context: Context): void {
    switch (statement.kind) {
      case "empty":
      case "declaration":
        return;
      case "block":
        return checkStatements(statement.body, createNestedContext(context));
      case "expression":
        return checkExpressionStatement(statement, context);
      case "if":
        return checkIf(statement, context);
      case "while":
      case "do":
        return checkWhile(statement, context);
      case "for":
        return checkFor(statement, context);
      case "switch":
        return checkSwitch(statement, context);
      case "break":
        if (context.loopDepth === 0 && context.switchDepth === 0)
          reportError(
            ANALYSIS_CODES.breakOutsideLoopOrSwitch,
            "break statement outside of loop or switch",
            statement,
          );
        return;
      case "continue":
        if (context.loopDepth === 0)
          reportError(
            ANALYSIS_CODES.continueOutsideLoop,
            "continue statement outside of loop",
            statement,
          );
        return;
      case "return":
        return checkReturn(statement, context);
      default:
        statement satisfies never;
    }
  }

  function checkSimpleExpression(expression: Expression, context: Context): void {
    if (expression.kind === "call") checkCall(expression, context, "statement");
    else checkExpression(expression, context, "read");
  }

  function checkEntryBlock(topLevel: Extract<TopLevel, { kind: "init" | "main" }>): void {
    checkStatements(
      topLevel.body,
      createContext({ owner: topLevel.kind, isInInit: topLevel.kind === "init" }),
    );
  }

  function checkParameterShadowing(parameter: FunctionParameter): void {
    const shadow = dataSymbols.get(parameter.name);
    if (shadow || hasConstant(parameter.name))
      reportWarning(
        ANALYSIS_CODES.shadowingParameter,
        `Function parameter '${parameter.name}' shadows ${shadow ? describeSymbol(shadow) : "built-in constant"} '${parameter.name}' declared on line ${declarationLines.get(parameter.name) ?? 0}.`,
        parameter,
      );
  }

  function checkFunction(topLevel: Extract<TopLevel, { kind: "function" }>): void {
    const functionEntry = functions.get(topLevel.name);
    if (!functionEntry || functionEntry.node !== topLevel) return;
    topLevel.parameters.forEach(checkParameterShadowing);
    checkStatements(
      topLevel.body,
      createContext({ functionEntry, owner: getFunctionOwner(topLevel.name) }),
    );
    if (functionEntry.hasReturnValue && functionEntry.hasVoidReturn)
      reportError(
        ANALYSIS_CODES.inconsistentReturns,
        `Function '${topLevel.name}' has inconsistent return statements. Some return a value and some don't.`,
        topLevel,
      );
    for (const parameter of topLevel.parameters)
      if (!functionEntry.usedParameters.has(parameter.name))
        reportWarning(
          ANALYSIS_CODES.unusedParameter,
          `Function argument '${parameter.name}' is never used`,
          parameter,
        );
  }

  function checkCombo(topLevel: Extract<TopLevel, { kind: "combo" }>): void {
    const comboEntry = combos.get(topLevel.name);
    if (!comboEntry || comboEntry.node !== topLevel) return;
    checkStatements(
      topLevel.body,
      createContext({ owner: getComboOwner(topLevel.name), isInCombo: true, isComboRoot: true }),
    );
  }

  const mainBlocks = topLevels.filter((topLevel) => topLevel.kind === "main");
  for (const topLevel of topLevels) {
    if (topLevel.kind === "init" || topLevel.kind === "main") checkEntryBlock(topLevel);
    else if (topLevel.kind === "function") checkFunction(topLevel);
    else if (topLevel.kind === "combo") checkCombo(topLevel);
  }
  if (mainBlocks.every((main) => main.body.length === 0))
    reportWarning(
      ANALYSIS_CODES.emptyMain,
      "No main block, or the main block is empty",
      FILE_START,
    );

  return caseValues;
}
