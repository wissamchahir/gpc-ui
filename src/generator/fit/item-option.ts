import type { ItemModel } from "../resolve/model.ts";
import { findOption } from "../options/catalog.ts";

export const readItemOption = (item: ItemModel, part: string, property: string) =>
  item.look.get(findOption(part, property)) ?? 0;
