import { countMeterCells } from "./meter.ts";
import { GAUGE_SCREEN_KINDS } from "../screens/kinds.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export function buildMeterLines(menu: ResolvedMenu): string[] {
  const cellCounts = menu.screens.map(countMeterCells);
  const gaugeInfoIndices = menu.model.screens
    .filter((screen) => GAUGE_SCREEN_KINDS.includes(screen.kind))
    .flatMap((screen) =>
      screen.rows.filter((row) => row.kind === "info").map((row) => row.argument),
    );
  const hasRowInfo = menu.model.infos.some((_, index) => !gaugeInfoIndices.includes(index));
  return [
    new Set(cellCounts).size === 1
      ? `define METER_CELLS = ${cellCounts[0]};`
      : buildNumberArray("SCREENS_METER_CELLS", cellCounts),
    `define HAS_INFO = ${encodeFlag(hasRowInfo)};`,
  ];
}
