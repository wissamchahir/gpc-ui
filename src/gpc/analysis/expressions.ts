import { ANALYSIS_CODES } from "./codes.ts";
import { LARGEST_SHIFT, foldBinaryOperation } from "../integer/arithmetic.ts";
import type { Expression } from "../ast.ts";
import {
  findBuiltinSignature,
  findSetValueSpecification,
  findSpecificationViolation,
  formatViolationMessage,
} from "../builtins.ts";
import { listConstantNames, findConstantValue } from "../../simulator/device/constants.ts";
import { TIME_MAXIMUM } from "../../simulator/device/zen-limits.ts";
import type { Reference } from "../../simulator/program.ts";
import { getFunctionOwner, getComboOwner, getComboCallEdge } from "./call-graph.ts";
import type { CallGraph } from "./call-graph.ts";
import { constantContext, findParameters } from "./context.ts";
import type { Context } from "./context.ts";
import type { ConstantEvaluator } from "./evaluate-constant.ts";
import type { Reporter } from "./report.ts";
import type { Symbols } from "./symbols.ts";

type Usage = "value" | "statement";
type Access = "read" | "write" | "readWrite";

const MAXIMUM_SUGGESTION_DISTANCE = 3;
const MAXIMUM_LENGTH_DIFFERENCE = 2;

function measureEditDistance(source: string, target: string): number {
  let previousRow = Array.from({ length: target.length + 1 }, (_, index) => index);
  for (let sourceIndex = 1; sourceIndex <= source.length; sourceIndex++) {
    const currentRow = [sourceIndex];
    for (let targetIndex = 1; targetIndex <= target.length; targetIndex++)
      currentRow.push(
        Math.min(
          (previousRow[targetIndex] ?? 0) + 1,
          (currentRow[targetIndex - 1] ?? 0) + 1,
          (previousRow[targetIndex - 1] ?? 0) +
            (source[sourceIndex - 1] === target[targetIndex - 1] ? 0 : 1),
        ),
      );
    previousRow = currentRow;
  }
  return previousRow[target.length] ?? 0;
}

export type ExpressionChecker = ReturnType<typeof createExpressionChecker>;

export function createExpressionChecker(
  { dataSymbols, functions, combos }: Symbols,
  { evaluateConstant, evaluateSize, resolveConstantSymbol }: ConstantEvaluator,
  { reportError, reportWarning, hasErrors }: Reporter,
  { addEdge }: CallGraph,
) {
  function suggestName(name: string, context: Context): string {
    const candidates = [
      ...(context.functionEntry?.parameters.keys() ?? []),
      ...dataSymbols.keys(),
      ...listConstantNames(),
    ];
    let best = "",
      bestDistance = MAXIMUM_SUGGESTION_DISTANCE;
    for (const candidate of candidates) {
      if (Math.abs(candidate.length - name.length) > MAXIMUM_LENGTH_DIFFERENCE) continue;
      const editDistance = measureEditDistance(name.toLowerCase(), candidate.toLowerCase());
      if (editDistance < bestDistance) {
        bestDistance = editDistance;
        best = candidate;
      }
    }
    return best ? ` Did you mean '${best}'?` : "";
  }

  function resolveName(
    expression:
      | Extract<Expression, { kind: "identifier" }>
      | Extract<Expression, { kind: "index" }>,
    context: Context,
    access: Access,
  ): Reference | null {
    const name = expression.name;
    const index = context.functionEntry?.parameters.get(name);
    if (context.functionEntry && index !== undefined) {
      context.functionEntry.usedParameters.add(name);
      return { kind: "parameter", name, index };
    }
    const symbol = dataSymbols.get(name);
    if (symbol) {
      if (symbol.symbolKind === "variable") {
        if (access !== "write") symbol.reads++;
        if (access !== "read") symbol.writes++;
        return { kind: "global", name, slot: symbol.slot, size: symbol.size };
      }
      if (symbol.symbolKind === "const") {
        const value = resolveConstantSymbol(symbol);
        if (value === undefined) {
          if (!symbol.isReported) {
            symbol.isReported = true;
            reportError(
              ANALYSIS_CODES.nonconstantExpression,
              `The constant '${name}' could not be computed at compile-time. All definitions must be possible to compute during compilation.`,
              symbol,
            );
          }
          return { kind: "const", value: 0 };
        }
        return { kind: "const", value };
      }
      symbol.data.isUsed = true;
      return { kind: "constantData", data: symbol.data };
    }
    const builtinConstant = findConstantValue(name);
    if (builtinConstant !== undefined) return { kind: "const", value: builtinConstant };
    if (functions.has(name)) {
      reportError(
        ANALYSIS_CODES.invalidFunctionName,
        `'${name}' is a function and cannot be used as a variable or value`,
        expression,
      );
      return null;
    }
    if (combos.has(name)) {
      reportError(
        ANALYSIS_CODES.invalidComboUsage,
        `'${name}' is a combo and cannot be used as a variable or value`,
        expression,
      );
      return null;
    }
    reportError(
      ANALYSIS_CODES.undefinedName,
      `'${name}' is not defined.${suggestName(name, context)}`,
      expression,
    );
    return null;
  }

  function checkIdentifier(
    expression: Extract<Expression, { kind: "identifier" }>,
    context: Context,
    access: Access,
    options: { isBare?: boolean },
  ): void {
    const reference = resolveName(expression, context, access);
    if (!reference) return;
    expression.reference = reference;
    if (reference.kind === "const" && access !== "read")
      reportError(
        ANALYSIS_CODES.invalidAssignment,
        `'${expression.name}' is a constant and cannot be used as a variable`,
        expression,
      );
    else if (reference.kind === "constantData") {
      if (access !== "read")
        reportError(
          ANALYSIS_CODES.invalidAssignment,
          `'${expression.name}' is a const array and cannot be used as a variable`,
          expression,
        );
      else if (!options.isBare && reference.data.dimensions.length)
        reportError(
          ANALYSIS_CODES.invalidArrayAccess,
          `Const array '${expression.name}' needs an index`,
          expression,
        );
    }
  }

  function checkUpdate(
    expression: Extract<Expression, { kind: "update" }>,
    context: Context,
  ): void {
    if (!isAssignable(expression.target)) {
      reportError(
        ANALYSIS_CODES.invalidIncrementTarget,
        "Increment/decrement requires a variable operand",
        expression,
      );
      checkExpression(expression.target, context, "read");
      return;
    }
    checkExpression(expression.target, context, "readWrite");
  }

  function checkBinary(
    expression: Extract<Expression, { kind: "binary" }>,
    context: Context,
  ): void {
    checkExpression(expression.left, context, "read");
    checkExpression(expression.right, context, "read");
    const left = evaluateConstant(expression.left, findParameters(context)),
      right = evaluateConstant(expression.right, findParameters(context));
    if (left !== undefined && right !== undefined) {
      if (expression.operator === "/" && foldBinaryOperation("/", left, right) === 0)
        reportWarning(
          ANALYSIS_CODES.constantDivisionIsZero,
          "Division with constant operands results in 0",
          expression,
        );
      if (expression.operator === "%" && foldBinaryOperation("%", left, right) === 0)
        reportWarning(
          ANALYSIS_CODES.constantRemainderIsZero,
          "Modulus with constant operands results in 0",
          expression,
        );
    }
    if (
      (expression.operator === "<<" || expression.operator === ">>") &&
      right !== undefined &&
      (right < 0 || right > LARGEST_SHIFT)
    )
      reportWarning(
        ANALYSIS_CODES.shiftOutOfRange,
        `Shift amount ${right} exceeds maximum of ${LARGEST_SHIFT} for 32-bit target`,
        expression,
      );
  }

  function checkAssign(
    expression: Extract<Expression, { kind: "assign" }>,
    context: Context,
  ): void {
    if (!isAssignable(expression.target)) {
      reportError(ANALYSIS_CODES.invalidAssignment, "Invalid assignment target", expression);
      checkExpression(expression.target, context, "read");
      checkExpression(expression.value, context, "read");
      return;
    }
    checkExpression(expression.value, context, "read");
    checkExpression(
      expression.target,
      context,
      expression.operator === "=" ? "write" : "readWrite",
    );
  }

  function checkSizeofOperand(
    expression: Extract<Expression, { kind: "sizeof" }>,
    operand: Expression,
    context: Context,
  ): void {
    if (operand.kind === "identifier" || operand.kind === "index") {
      const before = dataSymbols.get(operand.name);
      const hasBeenUsed = before?.symbolKind === "constantData" ? before.data.isUsed : false;
      checkExpression(operand, context, "read", { isBare: true });
      if (before?.symbolKind === "constantData") before.data.isUsed = hasBeenUsed;
      if (before?.symbolKind === "variable") before.reads--;
    } else
      reportError(
        ANALYSIS_CODES.invalidSizeOperand,
        "sizeof() requires a variable, array access, or type keyword",
        expression,
      );
    if (evaluateSize(expression, findParameters(context)) === undefined && !hasErrors())
      reportError(
        ANALYSIS_CODES.unresolvedSize,
        "sizeof() expression could not be resolved at compile time",
        expression,
      );
  }

  function checkSizeof(
    expression: Extract<Expression, { kind: "sizeof" }>,
    context: Context,
  ): void {
    if (typeof expression.operand === "string") {
      if (evaluateSize(expression, null) === undefined)
        reportError(
          ANALYSIS_CODES.unsupportedSize,
          `sizeof(${expression.operand}) is not supported`,
          expression,
        );
    } else checkSizeofOperand(expression, expression.operand, context);
    const value = evaluateSize(expression, findParameters(context));
    expression.reference = { kind: "const", value: value ?? 0 };
  }

  function checkAddress(
    expression: Extract<Expression, { kind: "address" }>,
    context: Context,
  ): void {
    const operand = expression.operand;
    if (operand.kind !== "identifier" && operand.kind !== "index") {
      reportError(
        ANALYSIS_CODES.invalidAddressOperand,
        "addr() only works with const arrays",
        expression,
      );
      checkExpression(operand, context, "read");
      return;
    }
    const symbol = dataSymbols.get(operand.name);
    if (symbol?.symbolKind === "constantData") {
      checkExpression(operand, context, "read", { isBare: true });
      return;
    }
    if (symbol?.symbolKind === "variable" || context.functionEntry?.parameters.has(operand.name)) {
      reportError(
        ANALYSIS_CODES.invalidAddressOperand,
        `addr() only works with const arrays. '${operand.name}' is a variable, not a const array.`,
        expression,
      );
      return;
    }
    checkExpression(operand, context, "read");
    reportError(
      ANALYSIS_CODES.invalidAddressOperand,
      `addr() only works with const arrays. '${operand.name}' is not a const array.`,
      expression,
    );
  }

  function checkExpression(
    expression: Expression,
    context: Context,
    access: Access,
    options: { isBare?: boolean } = {},
  ): void {
    switch (expression.kind) {
      case "number":
      case "string":
        return;
      case "identifier":
        return checkIdentifier(expression, context, access, options);
      case "index":
        return checkIndex(expression, context, access);
      case "call":
        return checkCall(expression, context, "value");
      case "unary":
        return checkExpression(expression.expression, context, "read");
      case "update":
        return checkUpdate(expression, context);
      case "binary":
        return checkBinary(expression, context);
      case "conditional":
        checkExpression(expression.condition, context, "read");
        checkExpression(expression.whenTrue, context, "read");
        checkExpression(expression.whenFalse, context, "read");
        return;
      case "assign":
        return checkAssign(expression, context);
      case "sizeof":
        return checkSizeof(expression, context);
      case "address":
        return checkAddress(expression, context);
      default:
        expression satisfies never;
    }
  }

  function isAssignable(expression: Expression): boolean {
    return expression.kind === "identifier" || expression.kind === "index";
  }

  function checkIndex(
    expression: Extract<Expression, { kind: "index" }>,
    context: Context,
    access: Access,
  ): void {
    for (const indexExpression of expression.index)
      checkExpression(indexExpression, context, "read");
    const reference = resolveName(expression, context, access);
    if (!reference) return;
    expression.reference = reference;
    const checkBounds = (label: string, bound: number, indexExpression: Expression): void => {
      const value = evaluateConstant(indexExpression, findParameters(context));
      if (value === undefined) return;
      if (value < 0)
        reportError(
          ANALYSIS_CODES.negativeIndex,
          `${label} '${expression.name}' accessed with negative index ${value}`,
          expression,
        );
      else if (value >= bound)
        reportError(
          ANALYSIS_CODES.indexOutOfBounds,
          `${label} '${expression.name}' index ${value} is out of bounds (size: ${bound})`,
          expression,
        );
    };
    if (reference.kind === "parameter") {
      reportError(
        ANALYSIS_CODES.invalidArrayAccess,
        "Array access is not supported on function parameters",
        expression,
      );
      return;
    }
    if (reference.kind === "const") {
      reportError(
        ANALYSIS_CODES.invalidArrayAccess,
        `'${expression.name}' is a constant and cannot be indexed`,
        expression,
      );
      return;
    }
    if (reference.kind === "global") {
      if (expression.index.length !== 1) {
        reportError(
          ANALYSIS_CODES.invalidArrayAccess,
          "2D array access not supported in this context",
          expression,
        );
        return;
      }
      const [onlyIndex] = expression.index;
      if (reference.size !== null && onlyIndex) checkBounds("Array", reference.size, onlyIndex);
      return;
    }
    if (reference.kind === "constantData") {
      if (access !== "read") {
        reportError(
          ANALYSIS_CODES.invalidAssignment,
          `'${expression.name}' is a const array and cannot be assigned`,
          expression,
        );
        return;
      }
      const dimensions = reference.data.dimensions;
      if (dimensions.length === 2 && expression.index.length === 1) {
        reportError(
          ANALYSIS_CODES.missingArrayDimension,
          `Const array '${expression.name}' is multi dimensional but is used as if it was single dimensional`,
          expression,
        );
        return;
      }
      if (expression.index.length !== dimensions.length) {
        reportError(
          ANALYSIS_CODES.invalidArrayAccess,
          `Const array '${expression.name}' is accessed with ${expression.index.length} index(es) but has ${dimensions.length} dimension(s)`,
          expression,
        );
        return;
      }
      dimensions.forEach((bound, dimensionIndex) => {
        const indexExpression = expression.index[dimensionIndex];
        if (indexExpression) checkBounds("Const array", bound, indexExpression);
      });
    }
  }

  type CallExpression = Extract<Expression, { kind: "call" }>;
  type BuiltinSignature = NonNullable<ReturnType<typeof findBuiltinSignature>>;

  function checkArguments(expression: CallExpression, context: Context): void {
    for (const argument of expression.argumentList) checkExpression(argument, context, "read");
  }

  function checkUserCall(
    expression: CallExpression,
    functionEntry: NonNullable<ReturnType<typeof functions.get>>,
    context: Context,
  ): void {
    expression.reference = {
      kind: "function",
      functionInformation: functionEntry.functionInformation,
    };
    functionEntry.functionInformation.isCalled = true;
    addEdge(context.owner, getFunctionOwner(expression.name));
    if (expression.argumentList.length !== functionEntry.functionInformation.parameterCount)
      reportError(
        ANALYSIS_CODES.wrongFunctionArgumentCount,
        `Function '${expression.name}' expects ${functionEntry.functionInformation.parameterCount} argument(s), but got ${expression.argumentList.length}`,
        expression,
      );
    checkArguments(expression, context);
  }

  function suggestFunction(name: string): string {
    let best = "",
      bestDistance = MAXIMUM_SUGGESTION_DISTANCE;
    for (const candidate of functions.keys()) {
      const editDistance = measureEditDistance(name, candidate);
      if (editDistance < bestDistance) {
        bestDistance = editDistance;
        best = candidate;
      }
    }
    return best;
  }

  function checkUnknownCall(expression: CallExpression, context: Context): void {
    const symbol = dataSymbols.get(expression.name);
    if (symbol || context.functionEntry?.parameters.has(expression.name))
      reportError(
        ANALYSIS_CODES.invalidFunctionName,
        `'${expression.name}' is not a function and cannot be called`,
        expression,
      );
    else if (combos.has(expression.name))
      reportError(
        ANALYSIS_CODES.invalidComboUsage,
        `'${expression.name}' is a combo and cannot be called as a function. Use combo keywords like combo_run(${expression.name}) instead.`,
        expression,
      );
    else {
      const best = suggestFunction(expression.name);
      reportError(
        ANALYSIS_CODES.undefinedFunction,
        `Function '${expression.name}' is not defined${best ? `. Did you mean '${best}'?` : ""}`,
        expression,
      );
    }
    checkArguments(expression, context);
  }

  function checkComboOnlyCall(expression: CallExpression, context: Context): void {
    if (!context.isInCombo) {
      if (expression.name === "wait")
        reportError(
          ANALYSIS_CODES.waitOutsideCombo,
          "wait() can only be used inside a combo",
          expression,
        );
      else
        reportError(
          ANALYSIS_CODES.invalidComboUsage,
          `'${expression.name}' is only allowed inside combos. Use '${expression.name}' within a combo block.`,
          expression,
        );
    } else if (!context.isComboRoot)
      reportError(
        ANALYSIS_CODES.invalidComboUsage,
        `'${expression.name}' is only allowed at the root level of combos, not inside nested blocks (if, while, for, etc.).`,
        expression,
      );
  }

  function checkBuiltinArgument(
    expression: CallExpression,
    signature: BuiltinSignature,
    index: number,
    constants: (number | undefined)[],
    context: Context,
  ): void {
    const argument = expression.argumentList[index];
    const specification = signature.argumentList[index];
    if (!argument || !specification) return;
    if (specification.isCombo) {
      checkComboArgument(expression, argument, context);
      constants.push(undefined);
      return;
    }
    if (specification.isLvalue) {
      if (!isAssignable(argument)) {
        reportError(
          ANALYSIS_CODES.invalidBuiltinArgumentExpression,
          `'${expression.name}' requires a variable or constant-index array element as first argument`,
          argument,
        );
        checkExpression(argument, context, "read");
      } else checkExpression(argument, context, "readWrite");
      constants.push(undefined);
      return;
    }
    checkExpression(argument, context, "read");
    const value = evaluateConstant(argument, findParameters(context));
    constants.push(value);
    if (value === undefined && signature.constantArguments?.includes(index))
      reportError(
        ANALYSIS_CODES.invalidBuiltinArgumentExpression,
        `Argument ${index + 1} of '${expression.name}' must be a compile-time constant`,
        argument,
      );
    if (value === undefined) return;
    let appliedSpecification = specification;
    if (expression.name === "set_val" && index === 1) {
      const identifier = constants[0];
      if (identifier === undefined) return;
      const valueSpecification = findSetValueSpecification(identifier);
      if (!valueSpecification) return;
      appliedSpecification = valueSpecification;
    }
    if (expression.name === "wait") {
      if (value < 0)
        reportError(
          ANALYSIS_CODES.waitDurationOutOfRange,
          `wait() duration ${value} is outside valid range [0..${TIME_MAXIMUM}]`,
          argument,
        );
      return;
    }
    const violation = findSpecificationViolation(appliedSpecification, value);
    if (violation) {
      const message = formatViolationMessage(
        index,
        expression.name,
        appliedSpecification,
        value,
        violation,
      );
      if (appliedSpecification.isSoft)
        reportWarning(ANALYSIS_CODES.discouragedBuiltinArgumentValue, message, argument);
      else reportError(ANALYSIS_CODES.invalidBuiltinArgumentValue, message, argument);
    }
  }

  function checkBuiltinCall(
    expression: CallExpression,
    signature: BuiltinSignature,
    context: Context,
    usage: Usage,
  ): void {
    expression.reference = { kind: "builtin", name: expression.name };
    if (signature.alias)
      reportWarning(
        signature.alias.code,
        `Function '${expression.name}' is deprecated, use '${signature.alias.to}'`,
        expression,
      );
    if (!signature.hasReturnValue && usage === "value")
      reportError(
        ANALYSIS_CODES.missingReturnValue,
        `Function '${expression.name}' does not return a value and cannot be used where a value is required`,
        expression,
      );
    if (signature.hasReturnValue && usage === "statement")
      reportError(
        ANALYSIS_CODES.discardedReturnValue,
        `Return value of '${expression.name}' is not used`,
        expression,
      );
    if (signature.isComboOnly) checkComboOnlyCall(expression, context);
    if (expression.argumentList.length !== signature.argumentList.length) {
      const message =
        expression.name === "wait"
          ? `wait() requires exactly 1 argument, got ${expression.argumentList.length}`
          : `Function '${expression.name}' expects ${signature.argumentList.length} argument(s), but got ${expression.argumentList.length}`;
      reportError(ANALYSIS_CODES.wrongBuiltinArgumentCount, message, expression);
      checkArguments(expression, context);
      return;
    }
    if (expression.name === "set_pvar" && context.loopDepth > 0)
      reportWarning(
        ANALYSIS_CODES.repeatedPersistentWrite,
        "'set_pvar': Using set_pvar in a loop may shorten device lifespan. You can ignore this warning if you know what you're doing.",
        expression,
      );
    if (expression.name === "combo_restart" && context.isInInit)
      reportWarning(
        ANALYSIS_CODES.redundantComboRestart,
        "combo_restart in init section is equivalent to combo_run",
        expression,
      );
    const constants: (number | undefined)[] = [];
    for (const index of expression.argumentList.keys())
      checkBuiltinArgument(expression, signature, index, constants, context);
  }

  function checkCall(
    expression: Extract<Expression, { kind: "call" }>,
    context: Context,
    usage: Usage,
  ): void {
    const functionEntry = functions.get(expression.name);
    if (functionEntry) return checkUserCall(expression, functionEntry, context);
    const signature = findBuiltinSignature(expression.name);
    if (!signature) return checkUnknownCall(expression, context);
    checkBuiltinCall(expression, signature, context, usage);
  }

  function checkComboArgument(
    call: Extract<Expression, { kind: "call" }>,
    argument: Expression,
    context: Context,
  ): void {
    if (argument.kind !== "identifier") {
      reportError(
        ANALYSIS_CODES.invalidComboArgument,
        `The argument to ${call.name}() must be a combo name, not an expression.`,
        argument,
      );
      checkExpression(argument, context, "read");
      return;
    }
    const combo = combos.get(argument.name);
    if (!combo) {
      if (
        dataSymbols.has(argument.name) ||
        functions.has(argument.name) ||
        context.functionEntry?.parameters.has(argument.name)
      )
        reportError(
          ANALYSIS_CODES.invalidComboArgument,
          `'${argument.name}' is not a combo and cannot be used as a combo name in ${call.name}(). Only combo names are allowed here.`,
          argument,
        );
      else
        reportError(
          ANALYSIS_CODES.undefinedCombo,
          `Combo '${argument.name}' is not defined. Make sure you've declared this combo before using it in ${call.name}().`,
          argument,
        );
      return;
    }
    argument.reference = { kind: "combo", index: combo.index };
    addEdge(context.owner, getComboOwner(argument.name));
    if (call.name === "call") addEdge(context.owner, getComboCallEdge(argument.name));
    if (
      (call.name === "combo_run" || call.name === "combo_resume") &&
      context.owner === getComboOwner(argument.name)
    )
      reportWarning(
        ANALYSIS_CODES.redundantComboCommand,
        `Combo '${argument.name}' is trying to ${call.name}() itself. This has no effect since the combo is already running.`,
        call,
      );
  }

  function checkConstantExpression(expression: Expression): void {
    checkExpression(expression, constantContext, "read");
  }

  return { checkExpression, checkCall, checkConstantExpression };
}
