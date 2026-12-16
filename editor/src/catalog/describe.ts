import { isJsonObject, type JsonObject } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { readAt, type Path } from "../document/path.ts";
import {
  ITEM_KINDS,
  PAGE_KIND,
  ROOT_MENU_KIND,
  SCREEN_KIND_BY_KEY,
  SCRIPT_KIND,
  isScreenKey,
  type ItemKind,
  type Kind,
} from "./kinds.ts";

const findItemKind = (node: JsonObject): ItemKind | null =>
  ITEM_KINDS.find((kind) => kind.key in node) ?? null;

export function describe(file: MenuFile, path: Path): Kind | null {
  const [first] = path;
  if (first === undefined) return SCRIPT_KIND;
  if (path.length === 1) {
    if (first === "menu") return ROOT_MENU_KIND;
    return isScreenKey(first) ? SCREEN_KIND_BY_KEY[first] : null;
  }
  const parent = readAt(file, path.slice(0, -2));
  if (path.at(-2) === "pages" && isJsonObject(parent) && "tabs" in parent) return PAGE_KIND;
  const node = readAt(file, path);
  return isJsonObject(node) ? findItemKind(node) : null;
}

export function readName(file: MenuFile, path: Path): string {
  const kind = describe(file, path);
  if (kind === null) return "";
  if (kind.nameKey === null) return kind.label;
  const node = readAt(file, path);
  const name = isJsonObject(node) ? node[kind.nameKey] : undefined;
  return typeof name === "string" ? name : "";
}

export function readDisplayName(file: MenuFile, path: Path): string {
  const name = readName(file, path);
  if (name !== "") return name;
  return describe(file, path)?.label ?? "";
}
