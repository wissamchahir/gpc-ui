import type { ScreenOptions } from "../menu/schema/screen/options.ts";
import { GRID_ROOM } from "../menu/measure/geometry.ts";
import type { Row, Screen } from "../menu/model.ts";
import type { Reader } from "../menu/reader.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

const GRID_LAYOUT_KEYS = ["columns", "gap", "align"] as const;

const GRID_KINDS: readonly Row["kind"][] = ["open", "action"];

export function canGridHold(kind: Row["kind"]): boolean {
  return GRID_KINDS.includes(kind);
}

export function readGridLayout(
  reader: Reader,
  given: Pick<ScreenOptions, "columns" | "gap" | "align">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem } = reader;
  if (given.columns === undefined && given.gap === undefined && given.align === undefined) return;
  if (screen.kind !== "grid") {
    for (const key of GRID_LAYOUT_KEYS)
      if (given[key] !== undefined)
        reportProblem(
          [...where, key],
          `Only an icon grid has this setting. Turn on ${mention("grid")} for this menu.`,
        );
    return;
  }
  screen.grid = {
    columns: given.columns ?? 0,
    gap: given.gap ?? 0,
    align: given.align ?? "center",
    room: GRID_ROOM,
  };
}
