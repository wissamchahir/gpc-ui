import { MAXIMUM_STEPPED_RANGE } from "../menu/limits.ts";
import type { Screen } from "../menu/model.ts";
import { measureBigSliderSpan, readSliderLook } from "../menu/row/looks.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import {
  addSpaceRows,
  addReservedScreen,
  checkId,
  createRow,
  createSetting,
} from "../menu/reader.ts";
import { readSpan, readUnits, readStoredValue } from "../menu/values/read.ts";

const DIGIT_EDITOR_EDIT = 1;

type NumberItem = Pick<
  ItemOf<"number">,
  | "number"
  | "minimum"
  | "maximum"
  | "default"
  | "step"
  | "bar"
  | "unit"
  | "decimals"
  | "edit"
  | "look"
  | "limits"
  | "wrap"
> & { id: string | undefined };

export function readNumberItem(
  reader: Reader,
  item: NumberItem,
  screen: Screen,
  where: string,
): void {
  const {
    reportProblem,
    content: { settings, editorScreens },
  } = reader;
  const id = checkId(reader, item.id, where);
  const { decimals, unit } = readUnits(reader, item, where);
  const { minimum, maximum, step } = readSpan(reader, item, decimals, where);
  const initial =
    item.default === undefined
      ? minimum
      : readStoredValue(reader, item.default, decimals, "default", where);
  if (initial < minimum || initial > maximum)
    reportProblem(
      where,
      `"default" must be ${decimals === 0 ? "a whole number" : "a number"} from ${item.minimum} to ${item.maximum}`,
    );
  if (item.bar && item.edit === "digits")
    reportProblem(where, "a bar is changed with LEFT and RIGHT; use a number for the digit editor");
  const isBigSlider = readSliderLook(reader, item, where);
  const setting = createSetting(reader, {
    id,
    label: item.number,
    style: item.bar ? "bar" : "number",
    minimum,
    maximum,
    initial,
    step,
    isStepGiven: item.step !== undefined,
    decimals,
    unit,
    shouldWrap: item.wrap === true,
  });
  settings.push(setting);
  const row = createRow(reader, item.number, "setting", settings.length - 1);
  const isWide = maximum - minimum > MAXIMUM_STEPPED_RANGE;
  if (!item.bar && (item.edit === "digits" || (item.edit === undefined && isWide))) {
    row.edit = DIGIT_EDITOR_EDIT;
    if (editorScreens.digits < 0)
      editorScreens.digits = addReservedScreen(reader, "EDIT", "digits", where).index;
  }
  screen.rows.push(row);
  if (isBigSlider) {
    setting.span = measureBigSliderSpan(reader, setting);
    addSpaceRows(reader, screen, setting.span);
  }
}
