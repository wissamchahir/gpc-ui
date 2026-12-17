import type { ScreenKey } from "../catalog/kinds.ts";
import { isJsonObject, parseJson, type Json, type JsonObject } from "./json.ts";
import { MENU_KEY } from "./structure.ts";
import { updateAt, type Path } from "./path.ts";

export type MenuFile = JsonObject & { readonly menu: JsonObject };

export const isMenuFile = (value: Json | undefined): value is MenuFile =>
  isJsonObject(value) && isJsonObject(value[MENU_KEY]);

export const hasCanvas = (file: MenuFile, screen: ScreenKey) =>
  file[screen] !== undefined && file[screen] !== false;

export const EMPTY_FILE: MenuFile = { name: "My script", menu: { title: "MENU", items: [] } };

export function parseMenuFile(text: string): MenuFile | null {
  const value = parseJson(text);
  return isMenuFile(value) ? value : null;
}

export const formatMenuFile = (file: MenuFile): string => `${JSON.stringify(file, null, 2)}\n`;

export function updateMenuFile(
  file: MenuFile,
  path: Path,
  update: (value: Json | undefined) => Json | undefined,
): MenuFile | null {
  const next = updateAt(file, path, update);
  return isMenuFile(next) ? next : null;
}
