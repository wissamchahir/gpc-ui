import { TYPE_SIZES, foldBinaryOperation, foldUnaryOperation } from "../integer/arithmetic.ts";
import type { Expression } from "../ast.ts";
import { findConstantValue } from "../../simulator/device/constants.ts";
import type { ConstantSymbol, DataSymbol } from "./symbols.ts";

const toTruth = (value: number | undefined): number | undefined => {
  if (value === undefined) return undefined;
  return value !== 0 ? 1 : 0;
};

export type ConstantEvaluator = ReturnType<typeof createConstantEvaluator>;

export function createConstantEvaluator(dataSymbols: ReadonlyMap<string, DataSymbol>) {
  function resolveConstantSymbol(symbol: ConstantSymbol): number | undefined {
    if (symbol.resolution.kind === "resolved") return symbol.resolution.value;
    if (symbol.resolution.kind === "resolving") return undefined;
    symbol.resolution = { kind: "resolving" };
    let value: number | undefined;
    if (symbol.expression) value = evaluateConstant(symbol.expression, null);
    else if (symbol.previous) {
      const previous = resolveConstantSymbol(symbol.previous);
      value = previous === undefined ? undefined : (previous + 1) | 0;
    } else value = 0;
    symbol.resolution = { kind: "resolved", value };
    return value;
  }

  function evaluateIdentifierSize(
    operand: Extract<Expression, { kind: "identifier" }>,
    parameters: ReadonlyMap<string, number> | null,
  ): number | undefined {
    if (parameters?.has(operand.name)) return undefined;
    const symbol = dataSymbols.get(operand.name);
    if (symbol?.symbolKind === "variable") return symbol.size ?? 1;
    if (symbol?.symbolKind === "constantData")
      return symbol.data.dimensions.length ? symbol.data.dimensions[0] : 1;
    return undefined;
  }

  function evaluateIndexSize(operand: Extract<Expression, { kind: "index" }>): number | undefined {
    const symbol = dataSymbols.get(operand.name);
    if (
      symbol?.symbolKind === "constantData" &&
      symbol.data.dimensions.length === 2 &&
      operand.index.length === 1
    )
      return symbol.data.dimensions[1];
    if (
      symbol?.symbolKind === "constantData" &&
      operand.index.length === symbol.data.dimensions.length
    )
      return 1;
    if (symbol?.symbolKind === "variable") return 1;
    return undefined;
  }

  function evaluateSize(
    expression: Extract<Expression, { kind: "sizeof" }>,
    parameters: ReadonlyMap<string, number> | null,
  ): number | undefined {
    if (typeof expression.operand === "string") {
      return TYPE_SIZES[expression.operand];
    }
    const operand = expression.operand;
    if (operand.kind === "identifier") return evaluateIdentifierSize(operand, parameters);
    if (operand.kind === "index") return evaluateIndexSize(operand);
    return undefined;
  }

  function evaluateBinary(
    expression: Extract<Expression, { kind: "binary" }>,
    parameters: ReadonlyMap<string, number> | null,
  ): number | undefined {
    if (expression.operator === "&&") {
      const left = evaluateConstant(expression.left, parameters);
      if (left === undefined) return undefined;
      if (left === 0) return 0;
      return toTruth(evaluateConstant(expression.right, parameters));
    }
    if (expression.operator === "||") {
      const left = evaluateConstant(expression.left, parameters);
      if (left === undefined) return undefined;
      if (left !== 0) return 1;
      return toTruth(evaluateConstant(expression.right, parameters));
    }
    const left = evaluateConstant(expression.left, parameters);
    const right = evaluateConstant(expression.right, parameters);
    if (left === undefined || right === undefined) return undefined;
    return foldBinaryOperation(expression.operator, left, right);
  }

  function evaluateConstant(
    expression: Expression,
    parameters: ReadonlyMap<string, number> | null,
  ): number | undefined {
    switch (expression.kind) {
      case "number":
        return expression.value;
      case "identifier": {
        if (parameters?.has(expression.name)) return undefined;
        const symbol = dataSymbols.get(expression.name);
        if (symbol)
          return symbol.symbolKind === "const" ? resolveConstantSymbol(symbol) : undefined;
        return findConstantValue(expression.name);
      }
      case "unary": {
        const value = evaluateConstant(expression.expression, parameters);
        if (value === undefined) return undefined;
        return foldUnaryOperation(expression.operator, value);
      }
      case "binary":
        return evaluateBinary(expression, parameters);
      case "conditional": {
        const condition = evaluateConstant(expression.condition, parameters);
        if (condition === undefined) return undefined;
        return evaluateConstant(
          condition !== 0 ? expression.whenTrue : expression.whenFalse,
          parameters,
        );
      }
      case "sizeof":
        return evaluateSize(expression, parameters);
      case "string":
      case "index":
      case "call":
      case "update":
      case "assign":
      case "address":
        break;
      default:
        expression satisfies never;
    }
    return undefined;
  }

  return { evaluateConstant, evaluateSize, resolveConstantSymbol };
}
