import { readTextColumns } from "../panel/read.ts";
import type { Screen } from "../menu/model.ts";
import { readPicture } from "../picture/bitmap.ts";
import type { ItemOf, Reader, ScreenSlot } from "../menu/reader.ts";
import { readScreenTitle, reserveScreen } from "../menu/reader.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import { readRoll } from "../menu/values/roll.ts";
import { addResult, RESULT_ONE_LINE_MESSAGE } from "../result/reader.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";
import { layoutText } from "../menu/measure/text.ts";
import { fillScreen } from "../menu/screens/fill-screen.ts";

export function readTextItem(
  reader: Reader,
  item: ItemOf<"text">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem, say } = reader;
  const label = item.text;
  if (item.look !== "result")
    for (const key of ["do", "button"] as const)
      if (item[key] !== undefined)
        reportProblem(
          [...where, key],
          `Only a result has this setting. Set ${mention("look")} to result, or take out this setting.`,
        );
  const target =
    item.look === "result"
      ? addResult(reader, item, where)
      : addTextScreen(reader, readScreenTitle(item, label), item.body, where);
  const isInColumns = (item.columns !== undefined && item.columns !== 1) || item.gap !== undefined;
  if (item.look === "result" && isInColumns)
    for (const key of ["columns", "gap"] as const)
      if (item[key] !== undefined) reportProblem([...where, key], RESULT_ONE_LINE_MESSAGE);
  if (item.look !== "result" && isInColumns) {
    Object.assign(target.screen, readTextColumns(say(item.body), item, where, reportProblem));
  } else if (item.look !== "result") {
    if (item.align !== undefined && item.align !== "left" && item.align !== "center")
      reportProblem(
        [...where, "align"],
        `Pick left or center. Right is only for text in ${mention("columns")}.`,
      );
    const rollMilliseconds = readRoll(item.roll);
    if (item.align === "center")
      Object.assign(
        target.screen,
        layoutText(say(item.body), "center", () => {}),
      );
    target.screen.isRolling = rollMilliseconds > 0;
    target.screen.rollMilliseconds = rollMilliseconds;
    if (item.pixels !== undefined)
      target.screen.argument =
        readPicture(reader, {
          source: item.pixels,
          isInverted: item.invert === true,
          place: "text",
          where,
        }) + 1;
    else if (item.invert !== undefined)
      reportProblem(
        [...where, "invert"],
        `Only a picture can be inverted. Add ${mention("pixels")}, or take out this setting.`,
      );
  } else if (item.pixels !== undefined) {
    reportProblem(
      [...where, "pixels"],
      "A result has its own icon, so it has no picture. Take out this setting.",
    );
  }
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "text"],
  });
}

function addTextScreen(reader: Reader, title: string, body: string, where: Path): ScreenSlot {
  const slot = reserveScreen(reader, title, where, "text");
  fillScreen(reader, { body, where, slot });
  return slot;
}
