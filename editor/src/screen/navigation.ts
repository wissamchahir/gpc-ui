import { describe, readName } from "../catalog/describe.ts";
import { isScreenKey } from "../catalog/kinds.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import type { ScreenPick } from "./layout.ts";
import { listRows, locate } from "./rows.ts";
import type { ZenFocus } from "./simulator.ts";

const SCRIPT_PATH: Path = [];

export function focusFor(path: Path | null): ZenFocus {
  const [first] = path ?? [];
  if (first === "splash") return "splash";
  if (first === "welcome") return "welcome";
  if (first === "menu") return "menu";
  return "home";
}

export const cursorFor = (file: MenuFile, path: Path | null): readonly number[] =>
  locate(file, path).cursor;

export function describeScreen(file: MenuFile, path: Path | null): string {
  const [first] = path ?? [];
  if (path === null || first === undefined) return "Home";
  if (first !== "menu")
    return isScreenKey(first) ? (describe(file, [first])?.label ?? "Home") : "Home";
  const { container, cursor } = locate(file, path);
  const owner = cursor.length > 0 ? container.slice(0, -1) : path;
  if (owner.length <= 1) return "Menu";
  const name = readName(file, owner);
  return name === "" ? "Sub-menu" : name;
}

function shownContainer(
  file: MenuFile,
  path: Path,
): { container: Path; cursor: readonly number[] } {
  const { container, cursor } = locate(file, path);
  return cursor.length > 0 ? { container, cursor } : { container: [...path, "items"], cursor };
}

export function stepPath(file: MenuFile, selected: Path | null, direction: 1 | -1): Path | null {
  if (selected === null || selected[0] !== "menu") return null;
  const { container, cursor } = shownContainer(file, selected);
  const current = cursor.at(-1);
  const index = current === undefined ? 0 : current + direction;
  return listRows(file, container)[index] ?? null;
}

export function pickPath(file: MenuFile, selected: Path | null, pick: ScreenPick): Path | null {
  if (pick.kind === "scrollbar") return SCRIPT_PATH;
  if (selected === null || selected[0] !== "menu")
    return pick.kind === "screen" ? (selected ?? SCRIPT_PATH) : null;
  const { container } = shownContainer(file, selected);
  if (pick.kind !== "row") return container.slice(0, -1);
  return listRows(file, container)[pick.index] ?? null;
}
