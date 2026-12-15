import { analyze } from "./analysis/analyze.ts";
import type { Analysis } from "./analysis/analyze.ts";
import { Diagnostics } from "./diagnostics.ts";
import type { Diagnostic } from "./diagnostics.ts";
import { lex } from "./lexer/lex.ts";
import { parse } from "./parser/parse.ts";
import type { TopLevel } from "./ast.ts";

interface Failed {
  readonly kind: "failed";
  readonly diagnostics: readonly Diagnostic[];
}

type Parsed =
  | Failed
  | {
      readonly kind: "parsed";
      readonly topLevels: TopLevel[];
      readonly diagnostics: readonly Diagnostic[];
    };

type Analyzed =
  | Failed
  | {
      readonly kind: "analyzed";
      readonly topLevels: TopLevel[];
      readonly analysis: Analysis;
      readonly diagnostics: readonly Diagnostic[];
    };

function readTopLevels(source: string): { topLevels: TopLevel[] | null; diagnostics: Diagnostics } {
  const diagnostics = new Diagnostics();
  return { topLevels: parse(lex(source, diagnostics), diagnostics), diagnostics };
}

function parseSource(source: string): Parsed {
  const { topLevels, diagnostics } = readTopLevels(source);
  if (!topLevels || diagnostics.hasErrors) return { kind: "failed", diagnostics: diagnostics.list };
  return { kind: "parsed", topLevels, diagnostics: diagnostics.list };
}

export function analyzeSource(source: string): Analyzed {
  const { topLevels, diagnostics } = readTopLevels(source);
  if (!topLevels) return { kind: "failed", diagnostics: diagnostics.list };
  const analysis = analyze(topLevels, diagnostics);
  if (diagnostics.hasErrors) return { kind: "failed", diagnostics: diagnostics.list };
  return { kind: "analyzed", topLevels, analysis, diagnostics: diagnostics.list };
}

export function parseSourceOrThrow(source: string): TopLevel[] {
  const parsed = parseSource(source);
  if (parsed.kind === "failed")
    throw new Error(
      parsed.diagnostics
        .filter((problem) => problem.severity === "error")
        .map((problem) => `Line ${problem.line}: ${problem.message}`)
        .join("\n"),
    );
  return parsed.topLevels;
}

export const diagnoseSource = (source: string): Diagnostic[] =>
  sortDiagnostics(analyzeSource(source).diagnostics);

export function sortDiagnostics(diagnostics: readonly Diagnostic[]): Diagnostic[] {
  return [...diagnostics].sort(
    (first, second) => first.line - second.line || first.column - second.column,
  );
}
