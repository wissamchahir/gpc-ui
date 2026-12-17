import { readName } from "../catalog/describe.ts";
import { ROOT_MENU_KIND, SUB_MENU_LABEL, findScreenKind } from "../catalog/kinds.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import { ITEMS_KEY, MENU_KEY, ROOT_MENU_PATH } from "../document/structure.ts";
import type { ScreenPick } from "./layout.ts";
import { listRows, locate } from "./rows.ts";
import type { ZenFocus } from "./simulator.ts";

export type StepDirection = 1 | -1;

const SCRIPT_PATH: Path = [];
const HOME_LABEL = "Home";
const ROOT_MENU_LENGTH = ROOT_MENU_PATH.length;

export function findFocus(path: Path | null): ZenFocus {
  const [first] = path ?? [];
  if (first === "splash") return "splash";
  if (first === "welcome") return "welcome";
  if (first === "screenSaver") return "screenSaver";
  if (first === MENU_KEY) return "menu";
  return "home";
}

function describeMenu(file: MenuFile, path: Path): string {
  const { container, cursor } = locate(file, path);
  const owner = cursor.length > 0 ? container.slice(0, -1) : path;
  if (owner.length <= ROOT_MENU_LENGTH) return ROOT_MENU_KIND.label;
  return readName(file, owner) ?? SUB_MENU_LABEL;
}

export function describeScreen(file: MenuFile, path: Path | null): string {
  if (path === null) return HOME_LABEL;
  const [first] = path;
  if (first === undefined) return HOME_LABEL;
  if (first === MENU_KEY) return describeMenu(file, path);
  return findScreenKind(first)?.label ?? HOME_LABEL;
}

function shownContainer(
  file: MenuFile,
  path: Path,
): { container: Path; cursor: readonly number[] } {
  const { container, cursor } = locate(file, path);
  return cursor.length > 0 ? { container, cursor } : { container: [...path, ITEMS_KEY], cursor };
}

export function stepPath(
  file: MenuFile,
  selected: Path | null,
  direction: StepDirection,
): Path | null {
  if (selected === null || selected[0] !== MENU_KEY) return null;
  const { container, cursor } = shownContainer(file, selected);
  const current = cursor.at(-1);
  const index = current === undefined ? 0 : current + direction;
  return listRows(file, container)[index] ?? null;
}

export function pickPath(file: MenuFile, selected: Path | null, pick: ScreenPick): Path | null {
  if (pick.kind === "scrollbar") return SCRIPT_PATH;
  if (selected === null || selected[0] !== MENU_KEY)
    return pick.kind === "screen" ? (selected ?? SCRIPT_PATH) : null;
  const { container } = shownContainer(file, selected);
  if (pick.kind !== "row") return container.slice(0, -1);
  return listRows(file, container)[pick.index] ?? null;
}
