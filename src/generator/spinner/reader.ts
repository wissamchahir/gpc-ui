import { readInfoItem } from "../info/reader.ts";
import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import type { Path } from "../menu/problem.ts";

export function readSpinnerItem(
  reader: Reader,
  item: ItemOf<"spinner">,
  screen: Screen,
  where: Path,
): void {
  const label = item.spinner;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "spinner", where);
  if (item.value !== undefined)
    readInfoItem(
      reader,
      { info: label, value: item.value, minimum: 0, maximum: 1 },
      target.screen,
      where,
      [...where, "spinner"],
    );
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "spinner"],
  });
}
