import type { ScreenModel } from "../resolve/model.ts";
import type { LibraryPart } from "../library/part.ts";
import { findOption } from "../options/catalog.ts";
import { LIST_SCREEN_KIND, TABLE_SCREEN_KIND, TEXT_SCREEN_KIND } from "../screens/kinds.ts";

export const MORE_ARROWS_SCREENS: readonly string[] = [
  LIST_SCREEN_KIND,
  TEXT_SCREEN_KIND,
  TABLE_SCREEN_KIND,
];

export const MORE_ARROW_WIDTH = 5;

export const MORE_ARROW_HEIGHT = 3;

const isMoreShown = (screen: ScreenModel) => {
  const shown = findOption("more", "shown");
  return (
    shown !== undefined && MORE_ARROWS_SCREENS.includes(screen.kind) && screen.look.get(shown) === 1
  );
};

export const morePart: LibraryPart = {
  name: "more-arrows",
  file: "more-arrows/library",
  isUsed: (menu) => menu.screens.some(isMoreShown),
  buildHeader: () => [
    `define MORE_ARROW_WIDTH = ${MORE_ARROW_WIDTH};`,
    `define MORE_ARROW_HEIGHT = ${MORE_ARROW_HEIGHT};`,
  ],
  placeholders: [
    { kind: "function", name: "is_more_arrows_shown", result: "0" },
    { kind: "function", name: "get_more_arrows_side_width", result: "0" },
    { kind: "function", name: "get_more_arrows_under_height", result: "0" },
    { kind: "function", name: "draw_more_arrows" },
  ],
};
