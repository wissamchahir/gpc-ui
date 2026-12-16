import { readName } from "../catalog/describe.ts";
import { SCREEN_KEYS } from "../catalog/kinds.ts";
import { findChildren } from "../components/children.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import { ROOT_MENU_PATH } from "../document/structure.ts";

const isNamed = (file: MenuFile, path: Path, name: string): boolean =>
  readName(file, path)?.toLowerCase() === name;

function searchTree(file: MenuFile, path: Path, name: string): Path | null {
  if (isNamed(file, path, name)) return path;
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
  const inMenu = searchTree(file, ROOT_MENU_PATH, needle);
  if (inMenu !== null) return inMenu;
  const screen = SCREEN_KEYS.find((key) => file[key] !== undefined && isNamed(file, [key], needle));
  return screen === undefined ? null : [screen];
}
