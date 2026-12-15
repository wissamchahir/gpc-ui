import { foldUnaryOperation } from "../gpc/integer/arithmetic.ts";
import type { Analysis } from "../gpc/analysis/analyze.ts";
import type { Expression, Statement, SwitchCase, TopLevel } from "../gpc/ast.ts";
import { findBuiltinSignature } from "../gpc/builtins.ts";
import { HangError } from "./runtime/hang-error.ts";
import {
  BUILTIN_IMPLEMENTATIONS,
  computeBinaryOperation,
  clearBitAt,
  setBitAt,
  setBitsAt,
} from "./runtime/builtins.ts";
import { SIGNAL_BREAK, SIGNAL_CONTINUE, SIGNAL_NONE, SIGNAL_RETURN } from "./program.ts";
import type {
  ComboDefinition,
  ComboStep,
  Evaluator,
  FunctionInformation,
  Program,
} from "./program.ts";
import type { Zen } from "./runtime/zen.ts";

interface Location {
  readonly locate: (zen: Zen) => number | undefined;
  readonly isOnStack: boolean;
}

const MAXIMUM_CALL_DEPTH = 200;
const CALL_STACK_MARGIN = 8;
const runNothing: Evaluator = () => SIGNAL_NONE;
const SET_BIT_BUILTINS = ["set_bit", "clear_bit", "set_bits"];

export function compileProgram(topLevels: TopLevel[], analysis: Analysis): Program {
  const { memorySize } = analysis;

  function compileLocation(expression: Expression): Location {
    if (expression.kind === "identifier") {
      const reference = expression.reference;
      if (reference?.kind === "global") {
        const slot = reference.slot;
        return { locate: () => slot, isOnStack: false };
      }
      if (reference?.kind === "parameter") {
        const index = reference.index;
        return { locate: (zen) => zen.framePointer + index, isOnStack: true };
      }
    } else if (expression.kind === "index" && expression.reference?.kind === "global") {
      const [firstIndex] = expression.index;
      if (firstIndex) {
        const { slot, size, name } = expression.reference;
        const limit = size ?? memorySize - slot;
        const evaluateIndex = compileExpression(firstIndex);
        const { line, column } = expression;
        return {
          isOnStack: false,
          locate: (zen) => {
            const index = evaluateIndex(zen);
            if (index < 0 || index >= limit) {
              zen.warn(
                `Array index out of bounds: ${name}[${index}] (size ${limit})`,
                line,
                column,
              );
              return undefined;
            }
            return slot + index;
          },
        };
      }
    }
    return { locate: () => undefined, isOnStack: false };
  }

  function compileIdentifier(expression: Extract<Expression, { kind: "identifier" }>): Evaluator {
    const reference = expression.reference;
    if (!reference) return () => 0;
    if (reference.kind === "global") {
      const slot = reference.slot;
      return (zen) => zen.memory[slot] ?? 0;
    }
    if (reference.kind === "parameter") {
      const index = reference.index;
      return (zen) => zen.stack[zen.framePointer + index] ?? 0;
    }
    if (reference.kind === "const") {
      const value = reference.value;
      return () => value;
    }
    if (reference.kind === "constantData") {
      const [firstValue] = reference.data.values;
      const value =
        reference.data.dimensions.length === 0 && firstValue !== undefined
          ? firstValue
          : reference.data.address;
      return () => value;
    }
    return () => 0;
  }

  function compileUpdate(expression: Extract<Expression, { kind: "update" }>): Evaluator {
    const location = compileLocation(expression.target);
    const delta = expression.operator === "++" ? 1 : -1;
    const isPrefix = expression.isPrefix;
    return (zen) => {
      const address = location.locate(zen);
      const cells = location.isOnStack ? zen.stack : zen.memory;
      const old = address === undefined ? 0 : (cells[address] ?? 0);
      const updated = (old + delta) | 0;
      if (address !== undefined) cells[address] = updated;
      return isPrefix ? updated : old;
    };
  }

  function compileBinary(expression: Extract<Expression, { kind: "binary" }>): Evaluator {
    const evaluateLeft = compileExpression(expression.left),
      evaluateRight = compileExpression(expression.right);
    const { line, column } = expression;
    if (expression.operator === "&&")
      return (zen) => (evaluateLeft(zen) !== 0 && evaluateRight(zen) !== 0 ? 1 : 0);
    if (expression.operator === "||")
      return (zen) => (evaluateLeft(zen) !== 0 || evaluateRight(zen) !== 0 ? 1 : 0);
    switch (expression.operator) {
      case "+":
        return (zen) => (evaluateLeft(zen) + evaluateRight(zen)) | 0;
      case "-":
        return (zen) => (evaluateLeft(zen) - evaluateRight(zen)) | 0;
      case "<":
        return (zen) => (evaluateLeft(zen) < evaluateRight(zen) ? 1 : 0);
      case ">":
        return (zen) => (evaluateLeft(zen) > evaluateRight(zen) ? 1 : 0);
      case "==":
        return (zen) => (evaluateLeft(zen) === evaluateRight(zen) ? 1 : 0);
      case "!=":
        return (zen) => (evaluateLeft(zen) !== evaluateRight(zen) ? 1 : 0);
    }
    const operator = expression.operator;
    return (zen) => {
      const left = evaluateLeft(zen);
      return computeBinaryOperation(zen, operator, left, evaluateRight(zen), line, column);
    };
  }

  function compileAssign(expression: Extract<Expression, { kind: "assign" }>): Evaluator {
    const location = compileLocation(expression.target);
    const evaluateValue = compileExpression(expression.value);
    const compoundOperator = expression.operator === "=" ? null : expression.operator.slice(0, -1);
    const { line, column } = expression;
    return (zen) => {
      const address = location.locate(zen);
      const cells = location.isOnStack ? zen.stack : zen.memory;
      let value = evaluateValue(zen);
      if (compoundOperator !== null)
        value = computeBinaryOperation(
          zen,
          compoundOperator,
          address === undefined ? 0 : (cells[address] ?? 0),
          value,
          line,
          column,
        );
      if (address !== undefined) cells[address] = value;
      return value;
    };
  }

  function compileAddress(expression: Extract<Expression, { kind: "address" }>): Evaluator {
    const operand = expression.operand;
    const data = operand.reference?.kind === "constantData" ? operand.reference.data : null;
    if (!data) return () => 0;
    if (operand.kind === "index" && data.dimensions.length === 1) {
      const [firstIndex] = operand.index;
      const [dimension] = data.dimensions;
      if (firstIndex && dimension !== undefined) {
        const evaluateIndex = compileExpression(firstIndex);
        return (zen) => data.address + Math.max(0, Math.min(evaluateIndex(zen), dimension - 1));
      }
    }
    const address = data.address;
    return () => address;
  }

  function compileExpression(expression: Expression): Evaluator {
    switch (expression.kind) {
      case "number": {
        const value = expression.value;
        return () => value;
      }
      case "string":
        return () => 0;
      case "identifier":
        return compileIdentifier(expression);
      case "index":
        return compileIndex(expression);
      case "call":
        return compileCall(expression);
      case "unary": {
        const evaluateOperand = compileExpression(expression.expression);
        const { operator } = expression;
        return (zen) => foldUnaryOperation(operator, evaluateOperand(zen));
      }
      case "update":
        return compileUpdate(expression);
      case "binary":
        return compileBinary(expression);
      case "conditional": {
        const evaluateCondition = compileExpression(expression.condition),
          evaluateWhenTrue = compileExpression(expression.whenTrue),
          evaluateWhenFalse = compileExpression(expression.whenFalse);
        return (zen) =>
          evaluateCondition(zen) !== 0 ? evaluateWhenTrue(zen) : evaluateWhenFalse(zen);
      }
      case "assign":
        return compileAssign(expression);
      case "sizeof": {
        const value = expression.reference?.kind === "const" ? expression.reference.value : 0;
        return () => value;
      }
      case "address":
        return compileAddress(expression);
      default:
        return expression satisfies never;
    }
  }

  function compileIndex(expression: Extract<Expression, { kind: "index" }>): Evaluator {
    const reference = expression.reference;
    const { line, column } = expression;
    if (reference?.kind === "global") {
      const location = compileLocation(expression);
      return (zen) => {
        const address = location.locate(zen);
        return address === undefined ? 0 : (zen.memory[address] ?? 0);
      };
    }
    if (reference?.kind === "constantData") {
      const data = reference.data;
      const isNumeric = data.values.length > 0;
      const [firstIndex, secondIndex] = expression.index;
      const [rows, columns] = data.dimensions;
      if (data.dimensions.length === 1 && firstIndex && rows !== undefined) {
        const evaluateIndex = compileExpression(firstIndex);
        return (zen) => {
          const index = evaluateIndex(zen);
          if (index < 0 || index >= rows) {
            zen.warn(
              `Const array index out of bounds: ${data.name}[${index}] (size ${rows})`,
              line,
              column,
            );
            return 0;
          }
          return isNumeric ? (data.values[index] ?? 0) : data.address + index;
        };
      }
      if (
        data.dimensions.length === 2 &&
        firstIndex &&
        secondIndex &&
        rows !== undefined &&
        columns !== undefined
      ) {
        const evaluateRow = compileExpression(firstIndex),
          evaluateColumn = compileExpression(secondIndex);
        return (zen) => {
          const row = evaluateRow(zen),
            columnIndex = evaluateColumn(zen);
          if (row < 0 || row >= rows || columnIndex < 0 || columnIndex >= columns) {
            zen.warn(
              `Const array index out of bounds: ${data.name}[${row}][${columnIndex}] (size ${rows}x${columns})`,
              line,
              column,
            );
            return 0;
          }
          return data.values[row * columns + columnIndex] ?? 0;
        };
      }
    }
    return () => 0;
  }

  function compileArgument(argument: Expression): Evaluator {
    const reference = argument.reference;
    if (reference?.kind !== "combo") return compileExpression(argument);
    const comboIndex = reference.index;
    return () => comboIndex;
  }

  function compileCall(expression: Extract<Expression, { kind: "call" }>): Evaluator {
    const reference = expression.reference;
    if (reference?.kind === "function")
      return compileUserCall(expression, reference.functionInformation);
    if (reference?.kind !== "builtin") return () => 0;
    const [target, ...restArguments] = expression.argumentList;
    if (SET_BIT_BUILTINS.includes(expression.name) && target)
      return compileBitCall(expression, target, restArguments);
    return compileBuiltinCall(expression);
  }

  function compileUserCall(
    expression: Extract<Expression, { kind: "call" }>,
    functionInformation: FunctionInformation,
  ): Evaluator {
    const argumentList = expression.argumentList.map(compileExpression);
    const argumentCount = argumentList.length;
    return (zen) => {
      const base = zen.stackPointer;
      if (
        zen.depth >= MAXIMUM_CALL_DEPTH ||
        base + argumentCount + CALL_STACK_MARGIN >= zen.stack.length
      )
        throw new HangError("callStackOverflow");
      for (const argument of argumentList) {
        const value = argument(zen);
        zen.stack[zen.stackPointer++] = value;
      }
      const savedFramePointer = zen.framePointer;
      zen.framePointer = base;
      zen.depth++;
      zen.tick();
      if (!functionInformation.run)
        throw new Error(`function '${functionInformation.name}' has no body`);
      const signal = functionInformation.run(zen);
      const result = signal === SIGNAL_RETURN ? zen.returnValue : 0;
      zen.depth--;
      zen.framePointer = savedFramePointer;
      zen.stackPointer = base;
      return result;
    };
  }

  function compileBitCall(
    expression: Extract<Expression, { kind: "call" }>,
    target: Expression,
    restArguments: readonly Expression[],
  ): Evaluator {
    const { name, line, column } = expression;
    const location = compileLocation(target);
    const rest = restArguments.map(compileExpression);
    return (zen) => {
      const address = location.locate(zen);
      const cells = location.isOnStack ? zen.stack : zen.memory;
      const [first = 0, second = 0, third = 0] = rest.map((evaluate) => evaluate(zen));
      if (address === undefined) return 0;
      const current = cells[address] ?? 0;
      if (name === "set_bit") cells[address] = setBitAt(zen, current, first, line, column);
      else if (name === "clear_bit") cells[address] = clearBitAt(zen, current, first, line, column);
      else cells[address] = setBitsAt(current, first, second, third);
      return 0;
    };
  }

  function compileBuiltinCall(expression: Extract<Expression, { kind: "call" }>): Evaluator {
    const { name, line, column } = expression;
    const signature = findBuiltinSignature(name);
    if (!signature) throw new Error(`built-in '${name}' has no signature`);
    const implementationName = signature.alias ? signature.alias.to : name;
    const implementation = BUILTIN_IMPLEMENTATIONS[implementationName];
    if (!implementation) throw new Error(`built-in '${implementationName}' has no implementation`);
    const argumentList = expression.argumentList.map(compileArgument);
    const specifications = signature.argumentList;
    return (zen) => {
      const values = argumentList.map((argument) => argument(zen));
      zen.checkArguments(name, specifications, values, line, column);
      return implementation(zen, values, line, column);
    };
  }

  function compileStatement(statement: Statement): Evaluator {
    switch (statement.kind) {
      case "empty":
      case "declaration":
        return () => SIGNAL_NONE;
      case "expression": {
        const evaluate = compileExpression(statement.expression);
        return (zen) => {
          evaluate(zen);
          return SIGNAL_NONE;
        };
      }
      case "block":
        return compileSequence(statement.body);
      case "if": {
        const evaluateCondition = compileExpression(statement.condition),
          runThen = compileStatement(statement.then),
          runElse = statement.otherwise ? compileStatement(statement.otherwise) : runNothing;
        return (zen) => (evaluateCondition(zen) !== 0 ? runThen(zen) : runElse(zen));
      }
      case "while": {
        const evaluateCondition = compileExpression(statement.condition),
          runBody = compileStatement(statement.body);
        return (zen) => {
          while (evaluateCondition(zen) !== 0) {
            zen.tick();
            const signal = runBody(zen);
            if (signal === SIGNAL_BREAK) break;
            if (signal === SIGNAL_RETURN) return signal;
          }
          return SIGNAL_NONE;
        };
      }
      case "do": {
        const evaluateCondition = compileExpression(statement.condition),
          runBody = compileStatement(statement.body);
        return (zen) => {
          do {
            zen.tick();
            const signal = runBody(zen);
            if (signal === SIGNAL_BREAK) break;
            if (signal === SIGNAL_RETURN) return signal;
          } while (evaluateCondition(zen) !== 0);
          return SIGNAL_NONE;
        };
      }
      case "for": {
        const initializers = statement.initializers.map(compileExpression),
          steps = statement.step.map(compileExpression);
        const evaluateCondition = statement.condition
          ? compileExpression(statement.condition)
          : null;
        const runBody = compileStatement(statement.body);
        return (zen) => {
          for (const initialize of initializers) initialize(zen);
          for (;;) {
            if (evaluateCondition && evaluateCondition(zen) === 0) break;
            zen.tick();
            const signal = runBody(zen);
            if (signal === SIGNAL_BREAK) break;
            if (signal === SIGNAL_RETURN) return signal;
            for (const step of steps) step(zen);
          }
          return SIGNAL_NONE;
        };
      }
      case "switch": {
        const evaluateSubject = compileExpression(statement.expression);
        const caseValues = statement.cases.map(readCaseValue);
        const bodies = statement.cases.map((switchCase) => compileSequence(switchCase.body));
        const defaultIndex = statement.cases.findIndex((switchCase) => !switchCase.value);
        return (zen) => {
          const subject = evaluateSubject(zen);
          let start = caseValues.findIndex((caseValue) => caseValue === subject);
          if (start < 0) start = defaultIndex;
          if (start < 0) return SIGNAL_NONE;
          for (const body of bodies.slice(start)) {
            const signal = body(zen);
            if (signal === SIGNAL_BREAK) return SIGNAL_NONE;
            if (signal !== SIGNAL_NONE) return signal;
          }
          return SIGNAL_NONE;
        };
      }
      case "break":
        return () => SIGNAL_BREAK;
      case "continue":
        return () => SIGNAL_CONTINUE;
      case "return": {
        const evaluateValue = statement.value ? compileExpression(statement.value) : null;
        return (zen) => {
          zen.returnValue = evaluateValue ? evaluateValue(zen) : 0;
          return SIGNAL_RETURN;
        };
      }
      default:
        return statement satisfies never;
    }
  }

  function readCaseValue(switchCase: SwitchCase): number | null {
    if (!switchCase.value) return null;
    const value = analysis.caseValues.get(switchCase);
    if (value === undefined) throw new Error("Switch case is missing its checked value");
    return value;
  }

  function compileSequence(statements: readonly Statement[]): Evaluator {
    const runs = statements.map(compileStatement);
    return (zen) => {
      for (const run of runs) {
        const signal = run(zen);
        if (signal !== SIGNAL_NONE) return signal;
      }
      return SIGNAL_NONE;
    };
  }

  function compileComboStep(statement: Statement): ComboStep {
    if (statement.kind === "expression" && statement.expression.kind === "call") {
      const [firstArgument] = statement.expression.argumentList;
      if (statement.expression.name === "wait" && firstArgument)
        return { kind: "wait", milliseconds: compileExpression(firstArgument) };
      if (statement.expression.name === "call" && firstArgument?.reference?.kind === "combo")
        return { kind: "call", combo: firstArgument.reference.index };
    }
    return { kind: "execute", run: compileStatement(statement) };
  }

  const initializers: Evaluator[] = [];
  const mains: Evaluator[] = [];
  const combos: ComboDefinition[] = [];
  for (const topLevel of topLevels) {
    if (topLevel.kind === "init") initializers.push(compileSequence(topLevel.body));
    else if (topLevel.kind === "main") mains.push(compileSequence(topLevel.body));
    else if (topLevel.kind === "function") {
      const entry = analysis.functions.get(topLevel.name);
      if (entry && entry.node === topLevel)
        entry.functionInformation.run = compileSequence(topLevel.body);
    } else if (topLevel.kind === "combo") {
      const entry = analysis.combos.get(topLevel.name);
      if (!entry || entry.node !== topLevel) continue;
      combos[entry.index] = {
        name: topLevel.name,
        index: entry.index,
        steps: topLevel.body.map(compileComboStep),
      };
    }
  }

  return {
    memorySize,
    initialMemory: Int32Array.from(analysis.initialMemory),
    variables: new Map(analysis.variables),
    initializers,
    mains,
    combos,
    remaps: analysis.remaps,
    unmaps: analysis.unmaps,
    dataBytes: Uint8Array.from(analysis.dataBytes),
    pool: analysis.pool,
  };
}
