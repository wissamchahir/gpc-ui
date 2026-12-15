import { LIST_SCREEN_KIND } from "../screens/kinds.ts";
import type { ResolvedMenu } from "./model.ts";

const FIRST_SCREEN = 0;

export function findRootScreen(menu: ResolvedMenu): number {
  const items = menu.file.menu.items;
  if (items?.length !== 1 || "pages" in menu.file.menu) return FIRST_SCREEN;
  const openedIndex = menu.screens.findIndex(
    (screen) => screen.source === items[0] && screen.parent === FIRST_SCREEN && screen.tab < 0,
  );
  const openedScreen = menu.screens[openedIndex];
  return openedIndex > FIRST_SCREEN &&
    openedScreen !== undefined &&
    openedScreen.kind !== LIST_SCREEN_KIND
    ? openedIndex
    : FIRST_SCREEN;
}
