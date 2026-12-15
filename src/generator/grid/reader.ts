import type { ScreenOptions } from "../menu/schema/screen/options.ts";
import { GRID_ROOM } from "../menu/measure/geometry.ts";
import type { Row, Screen } from "../menu/model.ts";
import type { Reader } from "../menu/reader.ts";

const GRID_KINDS: readonly Row["kind"][] = ["open", "action"];

export function canGridHold(kind: Row["kind"]): boolean {
  return GRID_KINDS.includes(kind);
}

export function readGridLayout(
  reader: Reader,
  given: Pick<ScreenOptions, "columns" | "gap" | "align">,
  screen: Screen,
  where: string,
): void {
  const { reportProblem } = reader;
  if (given.columns === undefined && given.gap === undefined && given.align === undefined) return;
  if (screen.kind !== "grid") {
    reportProblem(
      where,
      '"columns", "gap" and "align" lay out an icon grid; give the menu "grid": true',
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
