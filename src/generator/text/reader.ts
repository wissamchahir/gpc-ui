import { readTextColumns } from "../panel/read.ts";
import type { Screen } from "../menu/model.ts";
import { readPicture } from "../picture/bitmap.ts";
import type { ItemOf, Reader, ScreenSlot } from "../menu/reader.ts";
import { readScreenTitle, reserveScreen } from "../menu/reader.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import { readRoll } from "../menu/values/roll.ts";
import { addResult } from "../result/reader.ts";
import { layoutText } from "../menu/measure/text.ts";
import { fillScreen } from "../menu/screens/fill-screen.ts";

export function readTextItem(
  reader: Reader,
  item: ItemOf<"text">,
  screen: Screen,
  where: string,
): void {
  const { reportProblem, say } = reader;
  const label = item.text;
  if (item.look !== "result" && (item.do !== undefined || item.button !== undefined))
    reportProblem(where, '"do" and "button" are for a text item with "look": "result"');
  const target =
    item.look === "result"
      ? addResult(reader, item, where)
      : addTextScreen(reader, readScreenTitle(item, label), item.body, `"${label}"`);
  const isInColumns = (item.columns !== undefined && item.columns !== 1) || item.gap !== undefined;
  if (item.look === "result" && isInColumns)
    reportProblem(where, 'a result screen is one centered line, so it has no "columns" or "gap"');
  if (item.look !== "result" && isInColumns) {
    Object.assign(target.screen, readTextColumns(say(item.body), item, where, reportProblem));
  } else if (item.look !== "result") {
    if (item.align !== undefined && item.align !== "left" && item.align !== "center")
      reportProblem(
        where,
        '"align" must be "left" or "center"; "right" is for a text in "columns"',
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
    else if (item.invert !== undefined) reportProblem(where, '"invert" is for "pixels"');
  } else if (item.pixels !== undefined) {
    reportProblem(where, 'a result screen has its icon; "pixels" go on a plain text page');
  }
  addOpenRow(reader, screen, { label, id: item.id, index: target.index, where });
}

function addTextScreen(reader: Reader, title: string, body: string, where: string): ScreenSlot {
  const slot = reserveScreen(reader, title, "text");
  fillScreen(reader, { body, where, slot });
  return slot;
}
