import { collectIdentifiers, renameIdentifiers } from "./identifiers.ts";
import { isJsonList } from "./json.ts";
import { keepMenuFile, type Insertion } from "./insert.ts";
import type { MenuFile } from "./menu-file.ts";
import { lastIndexOf, readAt, updateAt, type Path } from "./path.ts";

export const remove = (file: MenuFile, path: Path): MenuFile =>
  keepMenuFile(
    file,
    updateAt(file, path, () => undefined),
  );

export function duplicate(file: MenuFile, path: Path): Insertion {
  const index = lastIndexOf(path);
  const node = readAt(file, path);
  if (index === null || node === undefined) return { file, path };
  const copy = renameIdentifiers(node, collectIdentifiers(file));
  const container = path.slice(0, -1);
  const next = updateAt(file, container, (list) =>
    isJsonList(list) ? list.toSpliced(index + 1, 0, copy) : list,
  );
  return { file: keepMenuFile(file, next), path: [...container, index + 1] };
}

export function move(file: MenuFile, path: Path, to: number): Insertion {
  const from = lastIndexOf(path);
  const container = path.slice(0, -1);
  const list = readAt(file, container);
  if (from === null || !isJsonList(list)) return { file, path };
  const target = Math.max(0, Math.min(list.length - 1, to));
  const node = list[from];
  if (target === from || node === undefined) return { file, path };
  const reordered = list.toSpliced(from, 1).toSpliced(target, 0, node);
  return {
    file: keepMenuFile(
      file,
      updateAt(file, container, () => reordered),
    ),
    path: [...container, target],
  };
}

export const countSiblings = (file: MenuFile, path: Path): number => {
  const list = readAt(file, path.slice(0, -1));
  return isJsonList(list) ? list.length : 0;
};
