import type { ResolvedMenu, ItemModel } from "../resolve/model.ts";

export function readItem(menu: ResolvedMenu, index: number): ItemModel {
  const item = menu.items[index];
  if (item === undefined) throw new Error(`the menu has no item ${index}`);
  return item;
}
