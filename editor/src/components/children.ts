import { describe } from "../catalog/describe.ts";
import { isJsonList } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { readAt, type Path } from "../document/path.ts";

export type Children = { readonly container: Path; readonly count: number };

export function findChildren(file: MenuFile, path: Path): Children | null {
  const childrenKey = describe(file, path)?.childrenKey ?? null;
  if (childrenKey === null) return null;
  const container = [...path, childrenKey];
  const list = readAt(file, container);
  return { container, count: isJsonList(list) ? list.length : 0 };
}
