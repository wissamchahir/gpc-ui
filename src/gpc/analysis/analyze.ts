import { ANALYSIS_CODES } from "./codes.ts";
import type { SwitchCase, TopLevel } from "../ast.ts";
import { checkCallGraph, createCallGraph } from "./call-graph.ts";
import { createConstantEvaluator } from "./evaluate-constant.ts";
import { createExpressionChecker } from "./expressions.ts";
import { allocateStorage, layoutDirectives, reportUnusedStorage } from "./layout.ts";
import { createReporter } from "./report.ts";
import { checkBodies } from "./statements.ts";
import { collectSymbols } from "./symbols.ts";
import type { ComboEntry, ConstantSymbol, FunctionEntry } from "./symbols.ts";
import type { ConstantEvaluator } from "./evaluate-constant.ts";
import type { ExpressionChecker } from "./expressions.ts";
import type { Reporter } from "./report.ts";
import type { Diagnostics } from "../diagnostics.ts";
import type { PoolRecord, Remap, VariableEntry } from "../../simulator/program.ts";

export { MAXIMUM_VARIABLES } from "./layout.ts";

export interface Analysis {
  readonly variables: Map<string, VariableEntry>;
  readonly initialMemory: number[];
  readonly memorySize: number;
  readonly pool: PoolRecord[];
  readonly functions: Map<string, FunctionEntry>;
  readonly combos: Map<string, ComboEntry>;
  readonly dataBytes: number[];
  readonly remaps: Remap[];
  readonly unmaps: number[];
  readonly caseValues: ReadonlyMap<SwitchCase, number>;
}

export function analyze(topLevels: readonly TopLevel[], diagnostics: Diagnostics): Analysis {
  const reporter = createReporter(diagnostics);
  const symbols = collectSymbols(topLevels, reporter);
  const evaluator = createConstantEvaluator(symbols.dataSymbols);
  const graph = createCallGraph();
  const checker = createExpressionChecker(symbols, evaluator, reporter, graph);
  const layoutInputs = { ...reporter, ...evaluator, ...checker, declareName: symbols.declareName };
  const storage = allocateStorage(topLevels, layoutInputs);
  checkDefinitions(symbols.constantSymbols, checker, evaluator, reporter);
  const directives = layoutDirectives(topLevels, layoutInputs);
  const caseValues = checkBodies(topLevels, symbols, checker, evaluator, reporter);
  checkCallGraph(graph, symbols, reporter);
  reportUnusedStorage(storage, reporter);
  return {
    ...storage.memory,
    functions: symbols.functions,
    combos: symbols.combos,
    ...directives,
    caseValues,
  };
}

function checkDefinitions(
  constantSymbols: readonly ConstantSymbol[],
  { checkConstantExpression }: ExpressionChecker,
  { resolveConstantSymbol }: ConstantEvaluator,
  { reportError }: Reporter,
): void {
  for (const symbol of constantSymbols) {
    if (symbol.expression) checkConstantExpression(symbol.expression);
    const value = resolveConstantSymbol(symbol);
    if (value === undefined && !symbol.isReported) {
      symbol.isReported = true;
      const isDefinition = symbol.kind === "define";
      reportError(
        ANALYSIS_CODES.nonconstantExpression,
        `The ${isDefinition ? "constant" : "enum value"} '${symbol.name}' could not be computed at compile-time. All ${isDefinition ? "definitions" : "enum values"} must be possible to compute during compilation.`,
        symbol,
      );
    }
  }
}
