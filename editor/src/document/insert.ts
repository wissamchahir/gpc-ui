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
import { isMenuFile, type MenuFile } from "./menu-file.ts";
import { lastIndexOf, readAt, updateAt, type Path } from "./path.ts";

export type NewItemKey = ItemKey | "page";
export type Insertion = { readonly file: MenuFile; readonly path: Path };
export type InsertionPoint = { readonly container: Path; readonly index: number | null };

const ROOT_ITEMS: Path = ["menu", "items"];

export const keepMenuFile = (file: MenuFile, next: Json | undefined): MenuFile =>
  isMenuFile(next) ? next : file;

export function insertScreen(file: MenuFile, key: ScreenKey): Insertion {
  if (file[key] !== undefined) return { file, path: [key] };
  return {
    file: keepMenuFile(
      file,
      updateAt(file, [key], () => SCREEN_TEMPLATES[key]),
    ),
    path: [key],
  };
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
  return keepMenuFile(file, { ...file, ...Object.fromEntries(missing) });
}

export function insertItem(file: MenuFile, key: NewItemKey, point: InsertionPoint): Insertion {
  const item = createItem(file, key);
  const prepared = addRequirements(file, key);
  const list = readAt(prepared, point.container);
  const index = point.index ?? (isJsonList(list) ? list.length : 0);
  const next = updateAt(prepared, point.container, (value) =>
    isJsonList(value) ? value.toSpliced(index, 0, item) : [item],
  );
  return { file: keepMenuFile(file, next), path: [...point.container, index] };
}

export function findInsertionPoint(file: MenuFile, selected: Path | null): InsertionPoint {
  if (selected === null || selected.length < 2) return { container: ROOT_ITEMS, index: null };
  if (describe(file, selected)?.childrenKey === "items")
    return { container: [...selected, "items"], index: null };
  const index = lastIndexOf(selected);
  return { container: selected.slice(0, -1), index: index === null ? null : index + 1 };
}
