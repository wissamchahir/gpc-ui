import { GAUGE_ENDS_MESSAGE } from "./schema.ts";
import { readInfoItem } from "../info/reader.ts";
import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import { readNumberItem } from "../number/reader.ts";

export function readGaugeItem(
  reader: Reader,
  item: ItemOf<"gauge">,
  screen: Screen,
  where: string,
): void {
  const { reportProblem } = reader;
  const label = item.gauge;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "gauge", where);
  if (item.value !== undefined) {
    if (!Number.isInteger(item.minimum) || !Number.isInteger(item.maximum))
      reportProblem(where, GAUGE_ENDS_MESSAGE);
    for (const key of ["default", "step", "wrap", "decimals"] as const)
      if (item[key] !== undefined)
        reportProblem(
          where,
          `"${key}" is for a gauge the player changes; a gauge with a "value" shows your variable`,
        );
    readInfoItem(
      reader,
      {
        info: label,
        value: item.value,
        minimum: item.minimum,
        maximum: item.maximum,
        unit: item.unit,
      },
      target.screen,
      where,
    );
  } else {
    readNumberItem(
      reader,
      {
        number: label,
        id: item.id,
        minimum: item.minimum,
        maximum: item.maximum,
        default: item.default,
        step: item.step,
        wrap: item.wrap,
        unit: item.unit,
        decimals: item.decimals,
        edit: "buttons",
      },
      target.screen,
      where,
    );
  }
  addOpenRow(reader, screen, { label, id: item.id, index: target.index, where });
}
