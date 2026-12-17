import { isJsonObject, type JsonObject } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { readAt, type Path } from "../document/path.ts";
import { MENU_KEY, PAGES_KEY, TABS_KEY } from "../document/structure.ts";
import {
  ITEM_KINDS,
  PAGE_KIND,
  ROOT_MENU_KIND,
  SCRIPT_KIND,
  findScreenKind,
  type ItemKind,
  type Kind,
} from "./kinds.ts";

const TOP_LEVEL_LENGTH = 1;

const findItemKind = (node: JsonObject): ItemKind | null =>
  ITEM_KINDS.find((kind) => kind.key in node) ?? null;

function isPage(file: MenuFile, path: Path): boolean {
  const pagesPath = path.slice(0, -1);
  const owner = readAt(file, pagesPath.slice(0, -1));
  return pagesPath.at(-1) === PAGES_KEY && isJsonObject(owner) && TABS_KEY in owner;
}

export function describe(file: MenuFile, path: Path): Kind | null {
  const [first] = path;
  if (first === undefined) return SCRIPT_KIND;
  if (path.length === TOP_LEVEL_LENGTH)
    return first === MENU_KEY ? ROOT_MENU_KIND : findScreenKind(first);
  if (first !== MENU_KEY) return null;
  if (isPage(file, path)) return PAGE_KIND;
  const node = readAt(file, path);
  return isJsonObject(node) ? findItemKind(node) : null;
}

export function readName(file: MenuFile, path: Path): string | null {
  const kind = describe(file, path);
  if (kind === null) return null;
  if (kind.nameKey === null) return kind.label;
  const node = readAt(file, path);
  const name = isJsonObject(node) ? node[kind.nameKey] : undefined;
  return typeof name === "string" && name !== "" ? name : null;
}

export const readDisplayName = (file: MenuFile, path: Path): string | null =>
  readName(file, path) ?? describe(file, path)?.label ?? null;
