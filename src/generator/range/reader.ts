import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { checkId, createRow, createSetting } from "../menu/reader.ts";
import { readSpan, readUnits, readStoredValue } from "../menu/values/read.ts";
import type { Path } from "../menu/problem.ts";

export function readRangeItem(
  reader: Reader,
  item: ItemOf<"range">,
  screen: Screen,
  where: Path,
): void {
  const {
    reportProblem,
    content: { settings },
    references: { aliases },
  } = reader;
  const id = checkId(reader, item.id, [...where, "id"], ["_low", "_high"]);
  const { decimals, unit } = readUnits(reader, item, where);
  const { minimum, maximum, step } = readSpan(reader, item, decimals, where);
  const gap =
    item.gap === undefined ? 0 : readStoredValue(reader, item.gap, decimals, [...where, "gap"]);
  if (gap < 0) reportProblem([...where, "gap"], "Use a gap of zero or more.");
  else if (gap > maximum - minimum)
    reportProblem(
      [...where, "gap"],
      `The gap ${item.gap} is more than the whole range, ${maximum - minimum}. Use a smaller gap.`,
    );
  const low =
    item.default === undefined
      ? minimum
      : readStoredValue(reader, item.default[0], decimals, [...where, "default", 0]);
  const high =
    item.default === undefined
      ? maximum
      : readStoredValue(reader, item.default[1], decimals, [...where, "default", 1]);
  if (item.default !== undefined && (low < minimum || high > maximum || high - low < gap))
    reportProblem(
      [...where, "default"],
      `Use two numbers from ${item.minimum} to ${item.maximum}, at least ${item.gap ?? 0} apart.`,
    );
  const index = settings.length;
  aliases.set(id, index);
  settings.push(
    createSetting(reader, {
      id: `${id}_low`,
      label: item.range,
      style: "range",
      minimum,
      maximum,
      initial: low,
      step,
      decimals,
      unit,
      gap,
    }),
  );
  settings.push(
    createSetting(reader, {
      id: `${id}_high`,
      label: item.range,
      style: "number",
      minimum,
      maximum,
      initial: high,
      step,
      decimals,
      unit,
      isHidden: true,
    }),
  );
  screen.rows.push(
    createRow(reader, {
      label: item.range,
      kind: "setting",
      argument: index,
      source: [...where, "range"],
    }),
  );
}
