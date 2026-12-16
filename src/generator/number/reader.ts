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
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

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
  where: Path,
  source: Path = [...where, "number"],
): void {
  const {
    reportProblem,
    content: { settings, editorScreens },
  } = reader;
  const id = checkId(reader, item.id, [...where, "id"]);
  const { decimals, unit } = readUnits(reader, item, where);
  const { minimum, maximum, step } = readSpan(reader, item, decimals, where);
  const initial =
    item.default === undefined
      ? minimum
      : readStoredValue(reader, item.default, decimals, [...where, "default"]);
  if (initial < minimum || initial > maximum)
    reportProblem(
      [...where, "default"],
      `Use ${decimals === 0 ? "a whole number" : "a number"} from ${item.minimum} to ${item.maximum}.`,
    );
  if (item.bar && item.edit === "digits")
    reportProblem(
      [...where, "edit"],
      `A bar changes with LEFT and RIGHT, so it has no digit editor. Take out this setting, or take out ${mention("bar")}.`,
    );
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
  const row = createRow(reader, {
    label: item.number,
    kind: "setting",
    argument: settings.length - 1,
    source,
  });
  const isWide = maximum - minimum > MAXIMUM_STEPPED_RANGE;
  if (!item.bar && (item.edit === "digits" || (item.edit === undefined && isWide))) {
    row.edit = DIGIT_EDITOR_EDIT;
    if (editorScreens.digits < 0)
      editorScreens.digits = addReservedScreen(reader, "EDIT", "digits", where).index;
  }
  screen.rows.push(row);
  if (isBigSlider) {
    setting.span = measureBigSliderSpan(reader, setting);
    addSpaceRows(reader, screen, setting.span, source);
  }
}
