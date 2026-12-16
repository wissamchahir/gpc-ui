import type { Look } from "../../options/catalog.ts";
import { FONT_CELL, formatNumber } from "../measure/geometry.ts";
import { BIG_SLIDER_LOOK } from "../../number/schema.ts";
import { mention } from "../mention.ts";
import type { Path } from "../problem.ts";
import type { ItemOf, Reader } from "../reader.ts";
import { checkTextFits } from "../measure/text.ts";

const SWITCH_TEXT_CHARACTERS = 9;
const RADIO_LOOK = "radio";
const BIG_ROOM = 116;
const BIG_BAR = 8;

export function readSwitchLook(reader: Reader, item: ItemOf<"switch">, where: Path): void {
  const { reportProblem } = reader;
  for (const key of ["on", "off"] as const) {
    const text = item[key];
    if (text === undefined) continue;
    if (item.look !== undefined && item.look !== "words")
      reportProblem(
        [...where, key],
        `This text only shows with the words look. Change ${mention("look")} to words, or take it out.`,
      );
    checkTextFits(text, [...where, key], SWITCH_TEXT_CHARACTERS, reportProblem);
  }
}

export function readSliderLook(
  reader: Reader,
  item: { look?: string | undefined; limits?: boolean | undefined; bar?: boolean | undefined },
  where: Path,
): boolean {
  const { reportProblem } = reader;
  if (item.look !== undefined && item.bar !== true)
    reportProblem([...where, "look"], `This look draws a slider. Turn on ${mention("bar")}.`);
  if (item.limits !== undefined && item.bar !== true)
    reportProblem(
      [...where, "limits"],
      `Limits show at the ends of a slider. Turn on ${mention("bar")}.`,
    );
  return item.look === BIG_SLIDER_LOOK && item.bar === true;
}

export function chooseBigFont(characters: number): "large" | "medium" {
  return characters * FONT_CELL.large.width <= BIG_ROOM ? "large" : "medium";
}

export function measureBigSliderSpan(
  reader: Reader,
  setting: { minimum: number; maximum: number; decimals: number; unit: string },
): number {
  const characters =
    Math.max(
      formatNumber(setting.minimum, setting.decimals).length,
      formatNumber(setting.maximum, setting.decimals).length,
    ) + setting.unit.length;
  const font = chooseBigFont(characters);
  return Math.ceil((FONT_CELL.small.height + FONT_CELL[font].height + BIG_BAR) / reader.rowStep);
}

export function readRadio(
  reader: Reader,
  item: Pick<ItemOf<"choice">, "look" | "mark" | "pick">,
  where: Path,
): boolean {
  const { reportProblem } = reader;
  const isRadio = item.look === RADIO_LOOK;
  if (item.mark !== undefined && !isRadio)
    reportProblem(
      [...where, "mark"],
      `A mark only applies to the radio look. Change ${mention("look")} to radio.`,
    );
  if (isRadio && item.pick !== undefined)
    reportProblem(
      [...where, "pick"],
      "A radio list shows every option, so it has no pick list. Take out the pick list.",
    );
  return isRadio;
}

export function readRowLook(source: Record<string, unknown>): Look | undefined {
  const {
    switch: switchLabel,
    number: numberLabel,
    choice: choiceLabel,
    look,
    limits,
    mark,
  } = source;
  if (typeof switchLabel === "string" && typeof look === "string")
    return { value: { switchLook: look } };
  if (typeof numberLabel === "string") {
    const value: Look[string] = {
      ...(typeof look === "string" && look !== BIG_SLIDER_LOOK ? { sliderLook: look } : {}),
      ...(limits === true ? { limits: true } : {}),
    };
    return Object.keys(value).length ? { value } : undefined;
  }
  if (typeof choiceLabel === "string" && typeof mark === "string")
    return { value: { radioMark: mark } };
  return undefined;
}

export function readSwitchTexts(
  sources: Record<string, unknown>[],
  words: { on: string; off: string },
): { texts: string[]; starts: number[] } {
  const texts = [words.on, words.off];
  const startIndexes = sources.map((source) => {
    const { switch: switchLabel, on: givenOn, off: givenOff } = source;
    if (typeof switchLabel !== "string") return 0;
    const on = typeof givenOn === "string" ? givenOn : words.on;
    const off = typeof givenOff === "string" ? givenOff : words.off;
    if (on === words.on && off === words.off) return 0;
    for (let start = 0; start < texts.length; start += 2)
      if (texts[start] === on && texts[start + 1] === off) return start;
    texts.push(on, off);
    return texts.length - 2;
  });
  return { texts, starts: startIndexes };
}
