import { describe } from "../catalog/describe.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { countAt, type Path } from "../document/path.ts";

export type Children = { readonly container: Path; readonly count: number };

export function findChildren(file: MenuFile, path: Path): Children | null {
  const childrenKey = describe(file, path)?.childrenKey ?? null;
  if (childrenKey === null) return null;
  const container = [...path, childrenKey];
  return { container, count: countAt(file, container) };
}
