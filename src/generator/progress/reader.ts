import { readInfoItem } from "../info/reader.ts";
import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import type { Path } from "../menu/problem.ts";

export function readProgressItem(
  reader: Reader,
  item: ItemOf<"progress">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem } = reader;
  const label = item.progress;
  const minimum = item.minimum ?? 0;
  const maximum = item.maximum ?? 100;
  if (minimum >= maximum)
    reportProblem([...where, "maximum"], `Use a maximum above the minimum, ${minimum}.`);
  const target = addReservedScreen(reader, readScreenTitle(item, label), "progress", where);
  readInfoItem(reader, { info: label, value: item.value, minimum, maximum }, target.screen, where, [
    ...where,
    "progress",
  ]);
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "progress"],
  });
}
