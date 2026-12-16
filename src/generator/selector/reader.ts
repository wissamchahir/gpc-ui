import { checkLayout } from "../menu/validation/layout.ts";
import type { ScreenOptions } from "../menu/schema/screen/options.ts";
import type { Row, Screen } from "../menu/model.ts";
import type { Reader } from "../menu/reader.ts";
import type { Path } from "../menu/problem.ts";

const UNSELECTABLE_ROW_KINDS: readonly Row["kind"][] = ["header", "info", "space", "fold"];

export function readSelector(
  reader: Reader,
  given: Pick<ScreenOptions, "selector" | "paged" | "grid">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem } = reader;
  if (given.selector !== true) return;
  checkLayout(given, "selector", ["grid", "paged"], where, reportProblem);
  screen.kind = "selector";
  for (const row of screen.rows)
    if (UNSELECTABLE_ROW_KINDS.includes(row.kind))
      reportProblem(
        row.source,
        "A selector shows one item at a time, so it has no headers, info rows, spaces or folds. Take this out.",
      );
}
