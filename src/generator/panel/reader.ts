import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import type { Path } from "../menu/problem.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";

export function readPanelItem(
  reader: Reader,
  item: ItemOf<"table"> | ItemOf<"dashboard">,
  screen: Screen,
  where: Path,
): void {
  const {
    references: { pendingPanels },
  } = reader;
  const label = "table" in item ? item.table : item.dashboard;
  const title = readScreenTitle(item, label);
  const target = addReservedScreen(reader, title, "panel", where);
  pendingPanels.push({ item, slot: target, where });
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where: [...where, "id"],
    source: [...where, "table" in item ? "table" : "dashboard"],
  });
}
