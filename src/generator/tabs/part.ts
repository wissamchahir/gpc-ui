import type { LibraryPart } from "../library/part.ts";
import { isTabbedScreen } from "../screens/read.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildByteArray, buildStringArray } from "../declarations/arrays.ts";

export const tabsPart: LibraryPart = {
  name: "tabs",
  file: "tabs/library",
  isUsed: (menu) => menu.screens.some(isTabbedScreen),
  buildHeader: (menu) => {
    const isScreenTabbed = menu.screens.map(isTabbedScreen);
    const counts = menu.screens.map((screen) =>
      isTabbedScreen(screen) ? (screen.source!["pages"] as unknown[]).length : 0,
    );
    const firsts = menu.screens.map((screen, index) => index - screen.tab);
    const sharedCount = counts.find((_, index) => isScreenTabbed[index]) ?? 0;
    const sharedFirst = firsts.find((_, index) => isScreenTabbed[index]) ?? 0;
    return [
      buildByteArray("SCREENS_TABBED", isScreenTabbed.map(encodeFlag)),
      buildByteArray(
        "SCREENS_TAB_LENGTH",
        menu.screens.map((screen) => screen.title.length),
      ),
      buildStringArray(
        "TAB_NAME",
        menu.screens.map((screen) => screen.title),
      ),
      buildByteArray(
        "SCREENS_TAB_FIRST",
        firsts.map((first, index) => (isScreenTabbed[index] ? first : sharedFirst)),
      ),
      buildByteArray(
        "SCREENS_TAB_COUNT",
        counts.map((count, index) => (isScreenTabbed[index] ? count : sharedCount)),
      ),
    ];
  },
  placeholders: [
    { kind: "function", name: "draw_tabs" },
    { kind: "function", name: "handle_tabs" },
    { kind: "function", name: "has_held_tab_button", result: "FALSE" },
  ],
};
