import { STORED_MAXIMUM, STORED_MINIMUM } from "../menu/limits.ts";
import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import { readSampling, readUnit, readVariable } from "../menu/values/read.ts";

export function readGraphItem(
  reader: Reader,
  item: ItemOf<"graph">,
  screen: Screen,
  where: string,
): void {
  const {
    reportProblem,
    content: { graphs },
  } = reader;
  const label = item.graph;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "graph", where);
  const variable = readVariable(reader, item.value, where);
  const unit = item.unit === undefined ? "" : readUnit(reader, item.unit, where);
  const isRangeValid = item.minimum < item.maximum;
  if (!isRangeValid)
    reportProblem(
      where,
      'a graph needs "minimum" and "maximum", whole numbers with minimum below maximum: the bottom and top of the plot',
    );
  else if (item.minimum < STORED_MINIMUM || item.maximum > STORED_MAXIMUM)
    reportProblem(
      where,
      `"minimum" and "maximum" must be between ${STORED_MINIMUM} and ${STORED_MAXIMUM}`,
    );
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
  addOpenRow(reader, screen, { label, id: item.id, index: target.index, where });
}
