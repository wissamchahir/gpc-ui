import { TAB_LOOKS, findOption, TITLE_POSITIONS } from "../../options/catalog.ts";
import { isTabbedScreen } from "../../screens/read.ts";
import type { ResolvedMenu, ScreenModel } from "../../resolve/model.ts";
import {
  buildFittedLengthArray,
  buildNumberArray,
  buildStringArray,
} from "../../declarations/arrays.ts";

export function buildTitleLines({ screens }: ResolvedMenu): string[] {
  let offset = 0;
  const starts: number[] = [];
  const titles = screens.map(readTitleText);
  for (const title of titles) {
    starts.push(offset);
    offset += title.length;
  }
  return [
    buildStringArray("SCREENS_TITLE", titles),
    buildFittedLengthArray("SCREENS_TITLE_LENGTH", titles),
    buildNumberArray("SCREENS_TITLE_FIRST", starts),
    buildNumberArray(
      "SCREENS_TITLE_CODE",
      titles.flatMap((title) => [...title].map((character) => character.charCodeAt(0))),
    ),
  ];
}
const TAB_BAR_LOOKS: readonly string[] = ["underline", "filled", "boxed"];
const SIDE_TITLE_POSITIONS: readonly string[] = ["left", "right"];
const hasTabBar = (screen: ScreenModel) =>
  isTabbedScreen(screen) &&
  TAB_BAR_LOOKS.some(
    (look) => look === TAB_LOOKS[screen.look.get(findOption("tabs", "look")) ?? 0],
  ) &&
  !SIDE_TITLE_POSITIONS.some(
    (position) =>
      position === TITLE_POSITIONS[screen.look.get(findOption("title", "position")) ?? 0],
  );

const readTitleText = (screen: ScreenModel) => (hasTabBar(screen) ? "" : screen.title);
