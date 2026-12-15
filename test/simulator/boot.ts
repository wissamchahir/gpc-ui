import assert from "node:assert/strict";
import { compile, Zen } from "../../src/simulator/index.ts";
import type { Diagnostic, ZenOptions } from "../../src/simulator/index.ts";

export function runCycles(source: string, cycles = 1): Zen {
  const zen = boot(source);
  for (let index = 0; index < cycles; index++) zen.step();
  return zen;
}

export function wrapInMain(body: string, declarations = ""): string {
  return `${declarations}\nmain { ${body} }`;
}

export function diagnose(source: string): readonly Diagnostic[] {
  return compile(source).diagnostics;
}

export function listCodes(severity: Diagnostic["severity"], source: string): string[] {
  return diagnose(source)
    .filter((diagnostic) => diagnostic.severity === severity)
    .flatMap((diagnostic) => diagnostic.code ?? []);
}

function describeDiagnostic({ code, line, column, message }: Diagnostic): string {
  return `${code} ${line}:${column} ${message}`;
}

export function compileFixture(source: string) {
  const result = compile(source);
  if (result.kind === "failed") assert.fail(result.diagnostics.map(describeDiagnostic).join("\n"));
  return result.program;
}

export function boot(source: string, options?: ZenOptions): Zen {
  return new Zen(compileFixture(source), options);
}
