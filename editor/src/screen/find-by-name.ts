import { readName } from "../catalog/describe.ts";
import { SCREEN_KEYS } from "../catalog/kinds.ts";
import { findChildren } from "../components/children.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";

function searchTree(file: MenuFile, path: Path, name: string): Path | null {
  if (readName(file, path).toLowerCase() === name) return path;
  const children = findChildren(file, path);
  if (children === null) return null;
  for (let index = 0; index < children.count; index += 1) {
    const found = searchTree(file, [...children.container, index], name);
    if (found !== null) return found;
  }
  return null;
}

export function findByName(file: MenuFile, name: string): Path | null {
  const needle = name.toLowerCase();
  const inMenu = searchTree(file, ["menu"], needle);
  if (inMenu !== null) return inMenu;
  const screen = SCREEN_KEYS.find(
    (key) => file[key] !== undefined && readName(file, [key]).toLowerCase() === needle,
  );
  return screen === undefined ? null : [screen];
}
