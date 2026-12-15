import { DASHBOARD_SCREEN_KIND, LIST_SCREEN_KIND, TABLE_SCREEN_KIND } from "../screens/kinds.ts";
import type { ResolvedMenu, ScreenModel } from "../resolve/model.ts";
import type { DrawingItem } from "../generate/menu-file.ts";
import {
  findSelectableRowCounts,
  canSkipTrailingRows,
} from "../generate/header/selectable-rows.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

const MINIMUM_MOVING_LIST_COUNT = 2;

export function buildPanelLines(menu: ResolvedMenu): string[] {
  const root: DrawingItem = menu.file.menu;
  const reach = findSelectableRowCounts(menu);
  const canTrimTrailingRows = canSkipTrailingRows(menu, reach);
  const isMovingList = (screen: ScreenModel, index: number) => {
    const count = canTrimTrailingRows ? reach[index] : screen.count;
    return (
      screen.kind === LIST_SCREEN_KIND && count !== undefined && count >= MINIMUM_MOVING_LIST_COUNT
    );
  };
  return [
    `define HAS_PANEL = ${encodeFlag(menu.screens.some((screen) => screen.kind === TABLE_SCREEN_KIND || screen.kind === DASHBOARD_SCREEN_KIND))};`,
    `define TOP_TABS = ${encodeFlag(Array.isArray(root["pages"]))};`,
    `define SHOULD_WRAP_LIST = ${encodeFlag(menu.model.style.listEnds === "wrap")};`,
    `define CAN_MOVE_LIST_CURSOR = ${encodeFlag(menu.screens.some(isMovingList))};`,
  ];
}
