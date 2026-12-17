import { describe } from "../catalog/describe.ts";
import type { ItemKey, ScreenKey } from "../catalog/kinds.ts";
import {
  FILE_REQUIREMENTS,
  ITEM_TEMPLATES,
  PAGE_TEMPLATE,
  SCREEN_TEMPLATES,
} from "../catalog/templates.ts";
import { collectIdentifiers, createUniqueIdentifier } from "./identifiers.ts";
import { isJsonList, type Json } from "./json.ts";
import { updateMenuFile, type MenuFile } from "./menu-file.ts";
import { countAt, lastIndexOf, type Path } from "./path.ts";
import { ITEMS_KEY, ROOT_ITEMS_PATH } from "./structure.ts";

export type NewItemKey = ItemKey | "page";
export type Insertion = { readonly file: MenuFile; readonly path: Path };
export type InsertionPoint = { readonly container: Path; readonly index: number | null };

export function insertScreen(file: MenuFile, key: ScreenKey): Insertion | null {
  const path = [key];
  if (file[key] !== undefined && file[key] !== false) return { file, path };
  const next = updateMenuFile(file, path, () => SCREEN_TEMPLATES[key]);
  return next === null ? null : { file: next, path };
}

function createItem(file: MenuFile, key: NewItemKey): Json {
  const taken = new Set(collectIdentifiers(file));
  const identify = (base: string): string => {
    const identifier = createUniqueIdentifier(base, taken);
    taken.add(identifier);
    return identifier;
  };
  return key === "page" ? PAGE_TEMPLATE(identify) : ITEM_TEMPLATES[key](identify);
}

function addRequirements(file: MenuFile, key: NewItemKey): MenuFile {
  const requirements = key === "page" ? undefined : FILE_REQUIREMENTS[key];
  if (requirements === undefined) return file;
  const missing = Object.entries(requirements).filter(([name]) => file[name] === undefined);
  return { ...file, ...Object.fromEntries(missing) };
}

export function insertItem(
  file: MenuFile,
  key: NewItemKey,
  point: InsertionPoint,
): Insertion | null {
  const item = createItem(file, key);
  const prepared = addRequirements(file, key);
  const index = point.index ?? countAt(prepared, point.container);
  const next = updateMenuFile(prepared, point.container, (value) =>
    isJsonList(value) ? value.toSpliced(index, 0, item) : [item],
  );
  return next === null ? null : { file: next, path: [...point.container, index] };
}

export function findInsertionPoint(file: MenuFile, selected: Path | null): InsertionPoint {
  if (selected === null || selected.length < 2) return { container: ROOT_ITEMS_PATH, index: null };
  if (describe(file, selected)?.childrenKey === ITEMS_KEY)
    return { container: [...selected, ITEMS_KEY], index: null };
  const index = lastIndexOf(selected);
  return { container: selected.slice(0, -1), index: index === null ? null : index + 1 };
}
