import type { ScreenModel } from "../resolve/model.ts";
import { readFontWidth } from "../measure/font-metrics.ts";
import { readScreenOption } from "../screens/read.ts";

const MAXIMUM_METER_CELLS = 6;

export function countMeterCells(screen: ScreenModel) {
  return Math.min(
    MAXIMUM_METER_CELLS,
    Math.floor(48 / readFontWidth(readScreenOption(screen, "value", "fontSize"))),
  );
}
