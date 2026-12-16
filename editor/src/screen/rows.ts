import { isJsonList, isJsonObject, type Json } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { formatPath, readAt, startsWith, type Path } from "../document/path.ts";

export type Location = { readonly container: Path; readonly cursor: readonly number[] };

const ROOT_LOCATION: Location = { container: ["menu", "items"], cursor: [] };

const hasItems = (node: Json | undefined, key: string): boolean =>
  isJsonObject(node) && key in node && isJsonList(node["items"]);

export function listRows(file: MenuFile, container: Path): readonly Path[] {
  const items = readAt(file, container);
  if (!isJsonList(items)) return [];
  return items.flatMap((node, index) => {
    const path = [...container, index];
    return hasItems(node, "header") ? [path, ...listRows(file, [...path, "items"])] : [path];
  });
}

function findDeepestPrefix(rows: readonly Path[], path: Path): number | null {
  const matches = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => startsWith(path, row))
    .toSorted((first, second) => second.row.length - first.row.length);
  return matches[0]?.index ?? null;
}

function walk(file: MenuFile, path: Path, location: Location): Location {
  const rows = listRows(file, location.container);
  const exact = rows.findIndex((row) => formatPath(row) === formatPath(path));
  if (exact >= 0) return { ...location, cursor: [...location.cursor, exact] };
  const parentIndex = findDeepestPrefix(rows, path);
  const parent = parentIndex === null ? undefined : rows[parentIndex];
  if (parentIndex === null || parent === undefined) return location;
  const inner = [...parent, "items"];
  const canEnter = hasItems(readAt(file, parent), "menu") && startsWith(path, inner);
  const cursor = [...location.cursor, parentIndex];
  return canEnter ? walk(file, path, { container: inner, cursor }) : { ...location, cursor };
}

export function locate(file: MenuFile, path: Path | null): Location {
  if (path === null || path[0] !== "menu") return ROOT_LOCATION;
  return walk(file, path, ROOT_LOCATION);
}
