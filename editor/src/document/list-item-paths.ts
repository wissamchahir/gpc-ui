import { isJsonList, isJsonObject, type Json } from "./json.ts";
import type { MenuFile } from "./menu-file.ts";
import type { Path } from "./path.ts";
import { ITEMS_KEY, MENU_KEY, PAGES_KEY } from "./structure.ts";

const CHILD_KEYS = [ITEMS_KEY, PAGES_KEY] as const;

function listDescendants(node: Json | undefined, path: Path): readonly Path[] {
  if (!isJsonObject(node)) return [];
  return CHILD_KEYS.flatMap((key) => {
    const children = node[key];
    if (!isJsonList(children)) return [];
    return children.flatMap((child, index) => {
      const childPath = [...path, key, index];
      return [childPath, ...listDescendants(child, childPath)];
    });
  });
}

export const listItemPaths = (file: MenuFile): readonly Path[] =>
  listDescendants(file[MENU_KEY], [MENU_KEY]);
