import { describe, readName } from "../catalog/describe.ts";
import { findScreenKind, ROOT_MENU_KIND } from "../catalog/kinds.ts";
import { findInsertionPoint } from "../document/insert.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";

export function describeTarget(file: MenuFile, selected: Path | null): string {
  const screen = findScreenKind(selected?.[0]);
  if (screen) return screen.label;
  const owner = findInsertionPoint(file, selected).container.slice(0, -1);
  const kind = describe(file, owner);
  if (kind === null || kind.key === "root") return ROOT_MENU_KIND.label;
  return readName(file, owner) ?? kind.label;
}
