import { isJsonList, isJsonObject, type Json } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { formatPath, hasPrefix, readAt, type Path } from "../document/path.ts";
import { HEADER_KEY, ITEMS_KEY, MENU_KEY, ROOT_ITEMS_PATH } from "../document/structure.ts";

export type MenuPosition = { readonly container: Path; readonly cursor: readonly number[] };

type RowMatch = { readonly row: Path; readonly index: number };

const ROOT_POSITION: MenuPosition = { container: ROOT_ITEMS_PATH, cursor: [] };

const hasItems = (node: Json | undefined, key: string): boolean =>
  isJsonObject(node) && key in node && isJsonList(node[ITEMS_KEY]);

export function listRows(file: MenuFile, container: Path): readonly Path[] {
  const items = readAt(file, container);
  if (!isJsonList(items)) return [];
  return items.flatMap((node, index) => {
    const path = [...container, index];
    return hasItems(node, HEADER_KEY) ? [path, ...listRows(file, [...path, ITEMS_KEY])] : [path];
  });
}

function findDeepestPrefix(rows: readonly Path[], path: Path): RowMatch | null {
  const matches = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => hasPrefix(path, row))
    .toSorted((first, second) => second.row.length - first.row.length);
  return matches[0] ?? null;
}

function walk(file: MenuFile, path: Path, position: MenuPosition): MenuPosition {
  const rows = listRows(file, position.container);
  const exact = rows.findIndex((row) => formatPath(row) === formatPath(path));
  if (exact >= 0) return { ...position, cursor: [...position.cursor, exact] };
  const parent = findDeepestPrefix(rows, path);
  if (parent === null) return position;
  const inner = [...parent.row, ITEMS_KEY];
  const canEnter = hasItems(readAt(file, parent.row), MENU_KEY) && hasPrefix(path, inner);
  const cursor = [...position.cursor, parent.index];
  return canEnter ? walk(file, path, { container: inner, cursor }) : { ...position, cursor };
}

export function locate(file: MenuFile, path: Path | null): MenuPosition {
  if (path === null || path[0] !== MENU_KEY) return ROOT_POSITION;
  return walk(file, path, ROOT_POSITION);
}
