import { collectIdentifiers, renameIdentifiers } from "./identifiers.ts";
import { isJsonList } from "./json.ts";
import type { Insertion } from "./insert.ts";
import { updateMenuFile, type MenuFile } from "./menu-file.ts";
import { lastIndexOf, readAt, type Path } from "./path.ts";

export const remove = (file: MenuFile, path: Path): MenuFile | null =>
  updateMenuFile(file, path, () => undefined);

export function duplicate(file: MenuFile, path: Path): Insertion | null {
  const index = lastIndexOf(path);
  const node = readAt(file, path);
  if (index === null || node === undefined) return { file, path };
  const copy = renameIdentifiers(node, collectIdentifiers(file));
  const container = path.slice(0, -1);
  const next = updateMenuFile(file, container, (list) =>
    isJsonList(list) ? list.toSpliced(index + 1, 0, copy) : list,
  );
  return next === null ? null : { file: next, path: [...container, index + 1] };
}

export function move(file: MenuFile, path: Path, to: number): Insertion | null {
  const from = lastIndexOf(path);
  const container = path.slice(0, -1);
  const list = readAt(file, container);
  if (from === null || !isJsonList(list)) return { file, path };
  const target = Math.max(0, Math.min(list.length - 1, to));
  const node = list[from];
  if (target === from || node === undefined) return { file, path };
  const reordered = list.toSpliced(from, 1).toSpliced(target, 0, node);
  const next = updateMenuFile(file, container, () => reordered);
  return next === null ? null : { file: next, path: [...container, target] };
}
