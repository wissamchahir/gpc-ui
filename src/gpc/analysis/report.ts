import type { Position } from "../ast.ts";
import type { Diagnostics } from "../diagnostics.ts";

export type Reporter = ReturnType<typeof createReporter>;

export function createReporter(diagnostics: Diagnostics) {
  return {
    reportError: (code: string | undefined, message: string, node: Position): void =>
      diagnostics.addError(code, message, node.line, node.column),
    reportWarning: (code: string | undefined, message: string, node: Position): void =>
      diagnostics.addWarning(code, message, node.line, node.column),
    hasErrors: (): boolean => diagnostics.hasErrors,
  };
}
