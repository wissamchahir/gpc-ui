import { isJsonObject, parseJson, type Json, type JsonObject } from "./json.ts";

export type MenuFile = JsonObject & { readonly menu: JsonObject };

export const isMenuFile = (value: Json | undefined): value is MenuFile =>
  isJsonObject(value) && isJsonObject(value["menu"]);

export const EMPTY_FILE: MenuFile = { name: "My script", menu: { title: "MENU", items: [] } };

export function parseMenuFile(text: string): MenuFile | null {
  const value = parseJson(text);
  return isMenuFile(value) ? value : null;
}

export const formatMenuFile = (file: MenuFile): string => `${JSON.stringify(file, null, 2)}\n`;
