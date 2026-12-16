import { STORED_MAXIMUM, STORED_MINIMUM } from "../menu/limits.ts";
import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import { readSampling, readUnit, readVariable } from "../menu/values/read.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

export function readGraphItem(
  reader: Reader,
  item: ItemOf<"graph">,
  screen: Screen,
  where: Path,
): void {
  const {
    reportProblem,
    content: { graphs },
  } = reader;
  const label = item.graph;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "graph", where);
  const variable = readVariable(reader, item.value, [...where, "value"]);
  const unit = item.unit === undefined ? "" : readUnit(reader, item.unit, where);
  const isRangeValid = item.minimum < item.maximum;
  if (!isRangeValid)
    reportProblem(
      [...where, "maximum"],
      `The top of the plot has to be above its bottom. Use a number above ${mention("minimum")}.`,
    );
  else
    for (const key of ["minimum", "maximum"] as const)
      if (item[key] < STORED_MINIMUM || item[key] > STORED_MAXIMUM)
        reportProblem([...where, key], `Use a number from ${STORED_MINIMUM} to ${STORED_MAXIMUM}.`);
  target.screen.argument = graphs.length;
  graphs.push({
    variable,
    minimum: isRangeValid ? item.minimum : 0,
    maximum: isRangeValid ? item.maximum : 1,
    unit,
    screen: target.index,
    info: -1,
    ...readSampling(item, "screen"),
  });
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "graph"],
  });
}
