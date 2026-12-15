import { ANALYSIS_CODES } from "./codes.ts";
import type { Expression, Position, TopLevel } from "../ast.ts";
import { isBuiltinFunction } from "../builtins.ts";
import { hasConstant } from "../../simulator/device/constants.ts";
import type { ConstantData, FunctionInformation } from "../../simulator/program.ts";
import type { Reporter } from "./report.ts";

export interface VariableSymbol {
  readonly symbolKind: "variable";
  readonly name: string;
  readonly slot: number;
  readonly size: number | null;
  readonly hasInitialValue: boolean;
  readonly line: number;
  readonly column: number;
  reads: number;
  writes: number;
}
export interface ConstantSymbol {
  readonly symbolKind: "const";
  readonly kind: "define" | "enum member";
  readonly name: string;
  readonly expression: Expression | null;
  readonly previous: ConstantSymbol | null;
  readonly line: number;
  readonly column: number;
  resolution: ConstantResolution;
  isReported: boolean;
}
interface DataReference {
  readonly symbolKind: "constantData";
  readonly data: ConstantData;
}
export type DataSymbol = VariableSymbol | ConstantSymbol | DataReference;

export interface FunctionEntry {
  readonly functionInformation: FunctionInformation;
  readonly node: Extract<TopLevel, { kind: "function" }>;
  readonly parameters: Map<string, number>;
  hasReturnValue: boolean;
  hasVoidReturn: boolean;
  readonly usedParameters: Set<string>;
}
export interface ComboEntry {
  readonly index: number;
  readonly node: Extract<TopLevel, { kind: "combo" }>;
}

type ConstantResolution =
  | { readonly kind: "unresolved" }
  | { readonly kind: "resolving" }
  | { readonly kind: "resolved"; readonly value: number | undefined };

const capitalize = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export function describeSymbol(symbol: DataSymbol): string {
  switch (symbol.symbolKind) {
    case "variable":
      return "variable";
    case "const":
      return symbol.kind;
    case "constantData":
      return "const array";
    default:
      return symbol satisfies never;
  }
}

export type Symbols = ReturnType<typeof collectSymbols>;

export function collectSymbols(
  topLevels: readonly TopLevel[],
  { reportError, reportWarning }: Reporter,
) {
  const dataSymbols = new Map<string, DataSymbol>();
  const declarationLines = new Map<string, number>();
  const functions = new Map<string, FunctionEntry>();
  const combos = new Map<string, ComboEntry>();

  function declareName(name: string, label: string, node: Position, symbol: DataSymbol): boolean {
    const heading = capitalize(label);
    if (hasConstant(name)) {
      reportError(
        ANALYSIS_CODES.reusedBuiltinName,
        `${heading} '${name}' conflicts with built-in constant '${name}'`,
        node,
      );
      return false;
    }
    const previous = dataSymbols.get(name);
    if (previous) {
      const previousLabel = describeSymbol(previous);
      const where = `line ${declarationLines.get(name)}`;
      if (previousLabel === label)
        reportError(
          ANALYSIS_CODES.duplicateName,
          `Redefinition of ${label} '${name}' detected (previously declared on ${where})`,
          node,
        );
      else
        reportError(
          ANALYSIS_CODES.reusedBuiltinName,
          `${heading} '${name}' conflicts with ${previousLabel} '${name}' declared on ${where}`,
          node,
        );
      return false;
    }
    if (isBuiltinFunction(name))
      reportWarning(
        ANALYSIS_CODES.reusedBuiltinName,
        `${heading} '${name}' reuses the name of a built-in function`,
        node,
      );
    dataSymbols.set(name, symbol);
    declarationLines.set(name, node.line);
    return true;
  }

  const constantSymbols: ConstantSymbol[] = [];
  for (const topLevel of topLevels) {
    switch (topLevel.kind) {
      case "define": {
        if (topLevel.value.kind === "string") {
          reportError(
            ANALYSIS_CODES.stringInDefine,
            "String literals are not allowed in define values",
            topLevel,
          );
          break;
        }
        const symbol: ConstantSymbol = {
          symbolKind: "const",
          kind: "define",
          name: topLevel.name,
          expression: topLevel.value,
          previous: null,
          line: topLevel.line,
          column: topLevel.column,
          resolution: { kind: "unresolved" },
          isReported: false,
        };
        declareName(topLevel.name, "definition", topLevel, symbol);
        constantSymbols.push(symbol);
        break;
      }
      case "enum": {
        let previous: ConstantSymbol | null = null;
        for (const member of topLevel.members) {
          const symbol: ConstantSymbol = {
            symbolKind: "const",
            kind: "enum member",
            name: member.name,
            expression: member.value,
            previous,
            line: member.line,
            column: member.column,
            resolution: { kind: "unresolved" },
            isReported: false,
          };
          declareName(member.name, "enum member", member, symbol);
          constantSymbols.push(symbol);
          previous = symbol;
        }
        break;
      }
      case "function": {
        const name = topLevel.name;
        if (isBuiltinFunction(name)) {
          const isSpecialBuiltin = name === "min" || name === "max" || name === "clamp";
          if (isSpecialBuiltin)
            reportError(
              ANALYSIS_CODES.conflictingBuiltinFunction,
              `Function '${name}' conflicts with built-in function '${name}' and has different behavior`,
              topLevel,
            );
          else
            reportError(
              ANALYSIS_CODES.reusedBuiltinName,
              `Function '${name}' conflicts with built-in function '${name}'`,
              topLevel,
            );
          break;
        }
        const previous = functions.get(name);
        if (previous) {
          reportError(
            ANALYSIS_CODES.duplicateName,
            `Redefinition of function '${name}' detected (previously declared on line ${previous.node.line})`,
            topLevel,
          );
          break;
        }
        const parameters = new Map<string, number>();
        topLevel.parameters.forEach((parameter, index) => {
          if (parameters.has(parameter.name))
            reportError(
              ANALYSIS_CODES.duplicateName,
              `Duplicate parameter name '${parameter.name}' in function '${name}'`,
              parameter,
            );
          else parameters.set(parameter.name, index);
        });
        functions.set(name, {
          functionInformation: {
            name,
            parameterCount: topLevel.parameters.length,
            run: null,
            isCalled: false,
          },
          node: topLevel,
          parameters,
          hasReturnValue: false,
          hasVoidReturn: false,
          usedParameters: new Set(),
        });
        break;
      }
      case "combo": {
        const previous = combos.get(topLevel.name);
        if (previous) {
          reportError(
            ANALYSIS_CODES.duplicateName,
            `Redefinition of combo '${topLevel.name}' detected (previously declared on line ${previous.node.line})`,
            topLevel,
          );
          break;
        }
        if (isBuiltinFunction(topLevel.name) || hasConstant(topLevel.name)) {
          reportError(
            ANALYSIS_CODES.reusedBuiltinName,
            `Combo '${topLevel.name}' conflicts with a built-in name`,
            topLevel,
          );
          break;
        }
        combos.set(topLevel.name, { index: combos.size, node: topLevel });
        break;
      }
      case "const":
      case "data":
      case "remap":
      case "unmap":
      case "variable":
      case "init":
      case "main":
        break;
      default:
        topLevel satisfies never;
    }
  }

  return { dataSymbols, declarationLines, functions, combos, constantSymbols, declareName };
}
