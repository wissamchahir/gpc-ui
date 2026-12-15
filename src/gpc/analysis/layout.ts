import { ANALYSIS_CODES } from "./codes.ts";
import { BITS_PER_BYTE } from "../integer/arithmetic.ts";
import type { TopLevel, VariableDeclaration } from "../ast.ts";
import type { Remap, VariableEntry } from "../../simulator/program.ts";
import type { ConstantEvaluator } from "./evaluate-constant.ts";
import type { ExpressionChecker } from "./expressions.ts";
import { createConstantPool } from "./pool.ts";
import {
  SIGNED_BYTE_MINIMUM,
  SIGNED_WORD_MINIMUM,
  UNSIGNED_BYTE_MAXIMUM,
  UNSIGNED_WORD_MAXIMUM,
} from "../integer/limits.ts";
import type { Reporter } from "./report.ts";
import type { Symbols, VariableSymbol } from "./symbols.ts";

type LayoutInputs = Pick<ConstantEvaluator, "evaluateConstant"> &
  Pick<ExpressionChecker, "checkConstantExpression"> &
  Reporter;

export const MAXIMUM_VARIABLES = 1020;

const DATA_WIDTH_RANGES = [
  { width: 1, minimum: SIGNED_BYTE_MINIMUM, maximum: UNSIGNED_BYTE_MAXIMUM },
  { width: 2, minimum: SIGNED_WORD_MINIMUM, maximum: UNSIGNED_WORD_MAXIMUM },
  { width: 3, minimum: -8388608, maximum: 16777215 },
] as const;
const FALLBACK_DATA_WIDTH = 4;
const DATA_WIDTH_WARNING_CODES: Readonly<Record<number, string | undefined>> = {
  2: ANALYSIS_CODES.twoByteData,
  3: ANALYSIS_CODES.threeByteData,
  4: ANALYSIS_CODES.fourByteData,
};

function measureDataWidth(value: number): number {
  const range = DATA_WIDTH_RANGES.find(
    (candidate) => value >= candidate.minimum && value <= candidate.maximum,
  );
  return range?.width ?? FALLBACK_DATA_WIDTH;
}

export function allocateStorage(
  topLevels: readonly TopLevel[],
  inputs: LayoutInputs & Pick<Symbols, "declareName">,
) {
  const { checkConstantExpression, declareName, evaluateConstant, reportError, reportWarning } =
    inputs;
  const { pool, constantDataEntries, declareConstant } = createConstantPool(inputs);
  const initialMemory: number[] = [];
  const variables = new Map<string, VariableEntry>();
  const variableSymbols: VariableSymbol[] = [];
  let slots = 0;

  function declareVariables(declaration: VariableDeclaration): void {
    for (const item of declaration.items) {
      let size: number | null = null;
      if (item.isArray && item.size) {
        checkConstantExpression(item.size);
        const value = evaluateConstant(item.size, null);
        if (value === undefined) {
          reportError(ANALYSIS_CODES.nonconstantArraySize, "Array size must be a constant", item);
          size = 1;
        } else if (value < 0) {
          reportError(
            ANALYSIS_CODES.negativeArraySize,
            `Array size cannot be negative (got ${value})`,
            item,
          );
          size = 1;
        } else {
          size = value;
          if (value === 0)
            reportWarning(
              ANALYSIS_CODES.aliasedEmptyArray,
              `Zero-size array '${item.name}' occupies no storage and aliases the next declared variable`,
              item,
            );
        }
      }
      let initialValue = 0;
      if (item.initializer) {
        checkConstantExpression(item.initializer);
        const value = evaluateConstant(item.initializer, null);
        if (value === undefined)
          reportError(
            ANALYSIS_CODES.nonconstantExpression,
            `The initial value of '${item.name}' could not be computed at compile-time.`,
            item,
          );
        else initialValue = value;
      }
      const count = size ?? 1;
      if (slots + count > MAXIMUM_VARIABLES) {
        const subject = size === null ? "Variable" : "Array";
        reportError(
          ANALYSIS_CODES.variableLimitExceeded,
          `${subject} '${item.name}' requires ${count} variable slot(s), exceeding the device's maximum of ${MAXIMUM_VARIABLES} variable slot(s) (${slots} slot(s) already allocated)`,
          item,
        );
      }
      const symbol: VariableSymbol = {
        symbolKind: "variable",
        name: item.name,
        slot: slots,
        size,
        hasInitialValue: item.initializer !== null,
        line: item.line,
        column: item.column,
        reads: 0,
        writes: 0,
      };
      if (declareName(item.name, "variable", item, symbol)) {
        variableSymbols.push(symbol);
        variables.set(item.name, { slot: slots, size });
      }
      for (let index = 0; index < count; index++)
        initialMemory[slots + index] = size === null ? initialValue : 0;
      slots += count;
    }
  }

  for (const topLevel of topLevels) {
    if (topLevel.kind === "variable") declareVariables(topLevel.declaration);
    else if (topLevel.kind === "const") declareConstant(topLevel);
  }
  for (const variableSymbol of variableSymbols)
    if (variableSymbol.size === 0 && variableSymbol.slot >= slots)
      reportError(
        ANALYSIS_CODES.unallocatedArrayAlias,
        `Zero-size array '${variableSymbol.name}' has no following variable to alias -- any access would write past the allocated variable table`,
        variableSymbol,
      );

  return {
    memory: { variables, initialMemory, memorySize: slots, pool },
    variableSymbols,
    constantDataEntries,
  };
}

export function layoutDirectives(
  topLevels: readonly TopLevel[],
  { checkConstantExpression, evaluateConstant, reportError, reportWarning }: LayoutInputs,
) {
  const dataBytes: number[] = [];
  const remaps: Remap[] = [];
  const unmaps: number[] = [];

  for (const topLevel of topLevels) {
    if (topLevel.kind === "remap" || topLevel.kind === "unmap") {
      if (topLevel.kind === "remap") {
        checkConstantExpression(topLevel.from);
        checkConstantExpression(topLevel.to);
        const fromIdentifier = evaluateConstant(topLevel.from, null);
        const toIdentifier = evaluateConstant(topLevel.to, null);
        if (fromIdentifier === undefined || toIdentifier === undefined) {
          reportError(
            ANALYSIS_CODES.nonconstantExpression,
            "remap and unmap need identifier constants",
            topLevel,
          );
          continue;
        }
        remaps.push({ from: fromIdentifier, to: toIdentifier });
      } else {
        checkConstantExpression(topLevel.target);
        const target = evaluateConstant(topLevel.target, null);
        if (target === undefined) {
          reportError(
            ANALYSIS_CODES.nonconstantExpression,
            "remap and unmap need identifier constants",
            topLevel,
          );
          continue;
        }
        unmaps.push(target);
      }
    } else if (topLevel.kind === "data") {
      for (const expression of topLevel.values) {
        checkConstantExpression(expression);
        const value = evaluateConstant(expression, null);
        if (value === undefined) {
          reportError(
            ANALYSIS_CODES.nonconstantExpression,
            "Data section values must be constant expressions",
            expression,
          );
          continue;
        }
        const width = measureDataWidth(value);
        const widthWarningCode = DATA_WIDTH_WARNING_CODES[width];
        if (widthWarningCode)
          reportWarning(
            widthWarningCode,
            `Data value requires ${width} bytes; subsequent data section indexes will be offset by ${width - 1}`,
            expression,
          );
        for (let byteIndex = 0; byteIndex < width; byteIndex++)
          dataBytes.push((value >> (BITS_PER_BYTE * byteIndex)) & UNSIGNED_BYTE_MAXIMUM);
      }
    }
  }

  return { dataBytes, remaps, unmaps };
}

export function reportUnusedStorage(
  { variableSymbols, constantDataEntries }: ReturnType<typeof allocateStorage>,
  { reportWarning }: Reporter,
): void {
  for (const variableSymbol of variableSymbols) {
    if (variableSymbol.reads === 0 && variableSymbol.writes === 0)
      reportWarning(
        ANALYSIS_CODES.unusedVariable,
        `Variable '${variableSymbol.name}' is declared but never directly used`,
        variableSymbol,
      );
    else if (variableSymbol.reads === 0)
      reportWarning(
        ANALYSIS_CODES.unreadVariable,
        `Variable '${variableSymbol.name}' is directly assigned but never directly read`,
        variableSymbol,
      );
    else if (variableSymbol.writes === 0 && !variableSymbol.hasInitialValue)
      reportWarning(
        ANALYSIS_CODES.unwrittenVariable,
        `Variable '${variableSymbol.name}' is directly read but never directly assigned (always has default value 0)`,
        variableSymbol,
      );
  }
  for (const declaration of constantDataEntries)
    if (!declaration.isUsed)
      reportWarning(
        ANALYSIS_CODES.unusedConstantArray,
        `Const array '${declaration.name}' is declared but never used`,
        declaration,
      );
}
