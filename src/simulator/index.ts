import { compileProgram } from "./compile-program.ts";
import type { Diagnostic } from "../gpc/diagnostics.ts";
import { analyzeSource, sortDiagnostics } from "../gpc/analyze-source.ts";
import type { Program } from "./program.ts";

export type { Diagnostic } from "../gpc/diagnostics.ts";
export { Zen, createStorage } from "./runtime/zen.ts";
export type { Storage, ZenOptions } from "./runtime/zen.ts";
export { findConstantValue } from "./device/constants.ts";

type Compilation =
  | { readonly kind: "failed"; readonly diagnostics: readonly Diagnostic[] }
  | {
      readonly kind: "compiled";
      readonly program: Program;
      readonly diagnostics: readonly Diagnostic[];
    };

export function compile(source: string): Compilation {
  const analyzed = analyzeSource(source);
  const diagnostics = sortDiagnostics(analyzed.diagnostics);
  if (analyzed.kind === "failed") return { kind: "failed", diagnostics };
  return {
    kind: "compiled",
    program: compileProgram(analyzed.topLevels, analyzed.analysis),
    diagnostics,
  };
}
