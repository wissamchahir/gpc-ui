import type { ScreenModel } from "../resolve/model.ts";
import { OLED_HEIGHT } from "../../simulator/display/oled.ts";
import { findOption } from "../options/catalog.ts";
import { readFontHeight, readFontWidth } from "../measure/font-metrics.ts";
import { pickGivenSize } from "../measure/given-size.ts";
import { readScreenOption } from "../screens/read.ts";

export function buildScreenLayout(screen: ScreenModel) {
  const readOption = (part: string, property: string) =>
    readScreenOption(screen, part, property) ?? 0;
  const measureInset = (part: string) => readOption(part, "border") + readOption(part, "padding");
  const measureInside = (part: string, width: number) =>
    pickGivenSize(readOption(part, "width"), width - 2 * readOption(part, "spacing")) -
    2 * measureInset(part);
  const readFontSize = (part: string) => readOption(part, "fontSize");
  function fit(part: string, characters: number, width: number, height = OLED_HEIGHT) {
    let size = readFontSize(part);
    while (size && (characters * readFontWidth(size) > width || readFontHeight(size) > height))
      size--;
    if (size !== readFontSize(part)) screen.look.set(findOption(part, "fontSize"), size);
  }
  function shrink(parts: string[], fits: () => boolean) {
    while (!fits()) {
      const part = parts.reduce((largest, next) =>
        readFontSize(next) > readFontSize(largest) ? next : largest,
      );
      if (!readFontSize(part)) return;
      screen.look.set(findOption(part, "fontSize"), readFontSize(part) - 1);
    }
  }
  const measureBar = (part: string) =>
    pickGivenSize(
      readOption(part, "height"),
      readFontHeight(readFontSize(part)) + 2 * measureInset(part),
    );
  return { readOption, measureInset, measureInside, readFontSize, fit, shrink, measureBar };
}

export type ScreenLayout = ReturnType<typeof buildScreenLayout>;
