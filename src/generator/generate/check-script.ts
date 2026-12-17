import { ANALYSIS_CODES } from "../../gpc/analysis/codes.ts";
import { analyzeSource, sortDiagnostics } from "../../gpc/analyze-source.ts";
import {
  estimateProgramBudget,
  findOverBudgetReason,
  type Budget,
} from "../../simulator/budget.ts";
import type { Diagnostic } from "../../simulator/index.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { MenuError } from "../menu/error.ts";
import type { Problem } from "../menu/problem.ts";
import { buildCodeLineProblem } from "./code-problem.ts";
import { LookError } from "./look-error.ts";
import { StrippingError } from "./stripping-error.ts";
import type { JoinedScript } from "./user-code.ts";

const LOOK_ERRORS: readonly string[] = [
  ANALYSIS_CODES.invalidBuiltinArgumentValue,
  ANALYSIS_CODES.constantValueOutOfRange,
];
const UNDEFINED_NAME = /^'(\w+)' is not defined/;
const EXAMPLE_IDENTIFIER = "RAPID_FIRE";
const VARIABLE_HINT = " Remove variables or shorten arrays.";

export interface CheckedScript {
  readonly script: string;
  readonly budget: Budget;
}

const describeSettingHint = (undefinedName: string | undefined, identifiers: string[]): string => {
  if (undefinedName === undefined) return "";
  const identifier = identifiers.find((candidate) => candidate === undefinedName.toUpperCase());
  return identifier === undefined
    ? ` The menu's values are read as setting[ID], with the id in capitals, like setting[${identifiers[0] ?? EXAMPLE_IDENTIFIER}].`
    : ` The menu's value for it is setting[${identifier}].`;
};

function describeCodeError(
  diagnostic: Diagnostic,
  identifiers: string[],
  firstCodeLine: number,
): Problem {
  const undefinedName = UNDEFINED_NAME.exec(diagnostic.message)?.[1];
  return buildCodeLineProblem(
    diagnostic.line - firstCodeLine + 1,
    diagnostic.message,
    diagnostic.code === ANALYSIS_CODES.variableLimitExceeded
      ? VARIABLE_HINT
      : describeSettingHint(undefinedName, identifiers),
  );
}

function reportErrors(
  menu: ResolvedMenu,
  range: JoinedScript["userLines"],
  diagnostics: readonly Diagnostic[],
): never {
  const errors = sortDiagnostics(diagnostics).filter(
    (diagnostic) => diagnostic.severity === "error",
  );
  const codeErrors = range
    ? errors.filter((diagnostic) => diagnostic.line >= range.first && diagnostic.line <= range.last)
    : [];
  if (range && codeErrors.length > 0) {
    const identifiers = menu.items.flatMap((item) => (item.name ? [item.name] : []));
    throw new MenuError(
      codeErrors.map((diagnostic) => describeCodeError(diagnostic, identifiers, range.first)),
    );
  }
  const limit = errors.find((error) => error.code === ANALYSIS_CODES.variableLimitExceeded);
  if (limit) throw new MenuError([{ path: [], message: `${limit.message}.${VARIABLE_HINT}` }]);
  const stripping = errors.find((diagnostic) => !LOOK_ERRORS.includes(diagnostic.code ?? ""));
  if (stripping) throw new StrippingError(stripping.line, stripping.message);
  const [firstError] = errors;
  if (!firstError) throw new Error("The compiler stopped without reporting an error.");
  throw new LookError(firstError.message);
}

export function checkScript(menu: ResolvedMenu, { text, userLines }: JoinedScript): CheckedScript {
  const analyzed = analyzeSource(text);
  if (analyzed.kind === "failed") reportErrors(menu, userLines, analyzed.diagnostics);
  const budget = estimateProgramBudget(analyzed.topLevels, analyzed.analysis);
  const reason = findOverBudgetReason(budget);
  if (reason) throw new MenuError([{ path: [], message: reason }]);
  return { script: text, budget };
}
