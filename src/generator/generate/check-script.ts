import { ANALYSIS_CODES } from "../../gpc/analysis/codes.ts";
import { diagnoseSource } from "../../gpc/analyze-source.ts";
import type { Diagnostic } from "../../simulator/index.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import type { JoinedScript } from "./user-code.ts";

const LOOK_ERRORS: readonly string[] = [
  ANALYSIS_CODES.invalidBuiltinArgumentValue,
  ANALYSIS_CODES.constantValueOutOfRange,
];
const EXAMPLE_IDENTIFIER = "RAPID_FIRE";
const UNDEFINED_NAME = /^'(\w+)' is not defined/;
export const LOOK_ERROR = "this look gives a size or position";
export const STRIPPING_ERROR = "Internal stripping error";

function describeCodeError(
  diagnostic: Diagnostic,
  identifiers: string[],
  firstCodeLine: number,
): string {
  const undefinedName = UNDEFINED_NAME.exec(diagnostic.message)?.[1];
  const identifier = undefinedName
    ? identifiers.find((candidate) => candidate === undefinedName.toUpperCase())
    : undefined;
  const hint = identifier ? ` The menu's value for it is setting[${identifier}].` : "";
  return `your code, line ${diagnostic.line - firstCodeLine + 1}: ${diagnostic.message}${hint}`;
}

export function checkScript(menu: ResolvedMenu, { text, userLines: range }: JoinedScript): string {
  const errors = diagnoseSource(text).filter((diagnostic) => diagnostic.severity === "error");
  const codeErrors = range
    ? errors.filter((diagnostic) => diagnostic.line >= range.first && diagnostic.line <= range.last)
    : [];
  if (range && codeErrors.length > 0) {
    const identifiers = menu.items.flatMap((item) => (item.name ? [item.name] : []));
    const described = codeErrors.map((diagnostic) =>
      describeCodeError(diagnostic, identifiers, range.first),
    );
    throw new Error(
      `${described.join("\n")}\nThe menu's values are read as setting[ID], with the id in capitals, like setting[${identifiers[0] ?? EXAMPLE_IDENTIFIER}].`,
    );
  }
  const stripping = errors.find((diagnostic) => !LOOK_ERRORS.includes(diagnostic.code ?? ""));
  if (stripping) {
    throw new Error(
      `${STRIPPING_ERROR}: shrinking the script left code the compiler refuses (line ${stripping.line}: ${stripping.message}). The menu and its look are fine; please report this with the menu file.`,
    );
  }
  const [firstError] = errors;
  if (firstError !== undefined) {
    throw new Error(
      `${LOOK_ERROR} the Zen cannot draw (${firstError.message}); make the parts bigger or the borders and padding smaller`,
    );
  }
  return text;
}
