import { GAUGE_ENDS_MESSAGE } from "./schema.ts";
import { readInfoItem } from "../info/reader.ts";
import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import { readNumberItem } from "../number/reader.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

export function readGaugeItem(
  reader: Reader,
  item: ItemOf<"gauge">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem } = reader;
  const label = item.gauge;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "gauge", where);
  if (item.value !== undefined) {
    for (const key of ["minimum", "maximum"] as const)
      if (!Number.isInteger(item[key])) reportProblem([...where, key], GAUGE_ENDS_MESSAGE);
    for (const key of ["default", "step", "wrap", "decimals"] as const)
      if (item[key] !== undefined)
        reportProblem(
          [...where, key],
          `The player can't change a gauge that shows ${mention("value")}. Take out this setting.`,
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
      [...where, "gauge"],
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
      [...where, "gauge"],
    );
  }
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "gauge"],
  });
}
