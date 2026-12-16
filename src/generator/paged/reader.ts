import { checkLayout } from "../menu/validation/layout.ts";
import { checkTextLength } from "../menu/validation/text-length.ts";
import type { ScreenOptions } from "../menu/schema/screen/options.ts";
import type { Screen, Setting } from "../menu/model.ts";
import type { Reader } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

const PAGE_LABEL_CHARACTERS = 6;

const PAGED_STYLES: readonly Setting["style"][] = ["switch", "number", "bar", "choice"];

export function readPaged(
  reader: Reader,
  given: Pick<ScreenOptions, "paged" | "pageLabel" | "grid">,
  screen: Screen,
  where: Path,
): void {
  const {
    reportProblem,
    content: { settings },
  } = reader;
  if (given.pageLabel !== undefined) {
    if (given.paged !== true)
      reportProblem(
        [...where, "pageLabel"],
        `The page label names the settings on a paged menu. Turn on ${mention("paged")} for this menu.`,
      );
    checkText(given.pageLabel, [...where, "pageLabel"], reportProblem);
    checkTextLength(
      given.pageLabel,
      [...where, "pageLabel"],
      PAGE_LABEL_CHARACTERS,
      reportProblem,
      " before the number",
    );
  }
  if (given.paged !== true) return;
  checkLayout(given, "paged", ["grid"], where, reportProblem);
  screen.kind = "paged";
  for (const row of screen.rows) {
    const setting = row.kind === "setting" ? settings[row.argument] : undefined;
    if (!setting || !PAGED_STYLES.includes(setting.style))
      reportProblem(
        row.source,
        "A paged menu shows one setting at a time, so it holds only switches, numbers and choices. Take this out.",
      );
  }
}
