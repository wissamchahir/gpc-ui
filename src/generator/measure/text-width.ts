import type { ScreenModel } from "../resolve/model.ts";
import { readScreenOption } from "../screens/read.ts";
import { readFontWidth } from "./font-metrics.ts";
import { pickGivenSize } from "./given-size.ts";
import { isTitlePositionVertical } from "../screens/title-position.ts";
import { MORE_ARROWS_POSITIONS } from "../options/catalog.ts";
import { MORE_ARROW_WIDTH } from "../more-arrows/part.ts";
import { OLED_WIDTH } from "../../simulator/display/oled.ts";

export function countTextCharacters(screen: ScreenModel, part = "text"): number {
  const screenWidth = pickGivenSize(
    readScreenOption(screen, "screen", "width"),
    OLED_WIDTH - 2 * readScreenOption(screen, "screen", "spacing"),
  );
  const areaWidth =
    screenWidth -
    2 *
      (readScreenOption(screen, "screen", "border") +
        readScreenOption(screen, "screen", "padding"));
  const titleSide =
    readScreenOption(screen, "title", "shown") &&
    isTitlePositionVertical(readScreenOption(screen, "title", "position"))
      ? pickGivenSize(
          readScreenOption(screen, "title", "width"),
          readFontWidth(readScreenOption(screen, "title", "fontSize")) +
            2 *
              (readScreenOption(screen, "title", "border") +
                readScreenOption(screen, "title", "padding")),
        ) + readScreenOption(screen, "title", "spacing")
      : 0;
  const moreSide =
    part === "text" &&
    readScreenOption(screen, "more", "shown") &&
    readScreenOption(screen, "more", "position") === MORE_ARROWS_POSITIONS.indexOf("right")
      ? MORE_ARROW_WIDTH + 2 * readScreenOption(screen, "more", "spacing")
      : 0;
  const boxWidth = pickGivenSize(
    readScreenOption(screen, part, "width"),
    areaWidth - titleSide - moreSide - 2 * readScreenOption(screen, part, "spacing"),
  );
  return Math.max(
    1,
    Math.floor(
      (boxWidth -
        2 *
          (readScreenOption(screen, part, "border") + readScreenOption(screen, part, "padding"))) /
        readFontWidth(readScreenOption(screen, part, "fontSize")),
    ),
  );
}
