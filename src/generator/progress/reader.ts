import { readInfoItem } from "../info/reader.ts";
import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";

export function readProgressItem(
  reader: Reader,
  item: ItemOf<"progress">,
  screen: Screen,
  where: string,
): void {
  const { reportProblem } = reader;
  const label = item.progress;
  const minimum = item.minimum ?? 0;
  const maximum = item.maximum ?? 100;
  if (minimum >= maximum)
    reportProblem(
      where,
      '"minimum" and "maximum" are whole numbers, with "minimum" below "maximum"',
    );
  const target = addReservedScreen(reader, readScreenTitle(item, label), "progress", where);
  readInfoItem(reader, { info: label, value: item.value, minimum, maximum }, target.screen, where);
  addOpenRow(reader, screen, { label, id: item.id, index: target.index, where });
}
