import type { ResolvedMenu, ItemModel } from "../resolve/model.ts";
import { listStatusItems } from "../status/items.ts";
import type { RowOffsets } from "./row.ts";
import { fitScreen } from "./screen.ts";
import { readPanelData } from "../panel/data.ts";
import { DASHBOARD_SCREEN_KIND, TABLE_SCREEN_KIND } from "../screens/kinds.ts";
import { buildMessageText, listMessages } from "../message/words.ts";
import { hasPoppingValues, listToastItems, measureToastCapacity } from "../toast/capacity.ts";

export function fitDrawing(menu: ResolvedMenu) {
  for (const item of menu.items) item.fullLabel = item.label;
  const statusItemIndexes = listStatusItems(menu);
  const messageLengths = listMessages(menu).map((name) => buildMessageText(menu, name).length);
  const panels = menu.screens.some(
    (screen) => screen.kind === TABLE_SCREEN_KIND || screen.kind === DASHBOARD_SCREEN_KIND,
  )
    ? readPanelData(menu)
    : null;
  const offsets = new Map<ItemModel, RowOffsets>();
  for (const [index, screen] of menu.screens.entries()) {
    fitScreen({ menu, screen, index, statusItemIndexes, messageLengths, panels, offsets });
  }
  if (hasPoppingValues(menu))
    for (const item of listToastItems(menu))
      item.fullLabel = item.fullLabel.slice(0, measureToastCapacity(menu));
}
