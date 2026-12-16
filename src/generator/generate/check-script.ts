import { ANALYSIS_CODES } from "../../gpc/analysis/codes.ts";
import { diagnoseSource } from "../../gpc/analyze-source.ts";
import type { Diagnostic } from "../../simulator/index.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { MenuError } from "../menu/error.ts";
import type { Problem } from "../menu/problem.ts";
import { buildCodeProblem, describeCodeLine } from "./code-problem.ts";
import { LookError } from "./look-error.ts";
import { StrippingError } from "./stripping-error.ts";
import type { JoinedScript } from "./user-code.ts";

const LOOK_ERRORS: readonly string[] = [
  ANALYSIS_CODES.invalidBuiltinArgumentValue,
  ANALYSIS_CODES.constantValueOutOfRange,
];
const UNDEFINED_NAME = /^'(\w+)' is not defined/;

function describeCodeError(
  diagnostic: Diagnostic,
  identifiers: string[],
  firstCodeLine: number,
): Problem {
  const undefinedName = UNDEFINED_NAME.exec(diagnostic.message)?.[1];
  const identifier = undefinedName
    ? identifiers.find((candidate) => candidate === undefinedName.toUpperCase())
    : undefined;
  const hint = identifier ? ` The menu's value for it is setting[${identifier}].` : "";
  return buildCodeProblem(
    describeCodeLine(diagnostic.line - firstCodeLine + 1, diagnostic.message) + hint,
  );
}

export function checkScript(menu: ResolvedMenu, { text, userLines: range }: JoinedScript): string {
  const errors = diagnoseSource(text).filter((diagnostic) => diagnostic.severity === "error");
  const codeErrors = range
    ? errors.filter((diagnostic) => diagnostic.line >= range.first && diagnostic.line <= range.last)
    : [];
  if (range && codeErrors.length > 0) {
    const identifiers = menu.items.flatMap((item) => (item.name ? [item.name] : []));
    throw new MenuError(
      codeErrors.map((diagnostic) => describeCodeError(diagnostic, identifiers, range.first)),
    );
  }
  const stripping = errors.find((diagnostic) => !LOOK_ERRORS.includes(diagnostic.code ?? ""));
  if (stripping) throw new StrippingError(stripping.line, stripping.message);
  if (errors.length > 0) throw new LookError();
  return text;
}
