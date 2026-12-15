import type { ResolvedMenu } from "../resolve/model.ts";
import { BAR_CHARACTERS, DEFAULT_READING_DIGITS } from "./reading-characters.ts";
import type { PanelCell } from "./cell.ts";
import { readItem } from "../lookup/item.ts";
import { countValueCharacters } from "../measure/value-width.ts";

export function countPanelCharacters(menu: ResolvedMenu, cell: PanelCell) {
  if (!cell.reading)
    return cell.item
      ? countValueCharacters(menu, readItem(menu, cell.item - 1), { kind: "panel" })
      : cell.text.length;
  return cell.reading.bar
    ? BAR_CHARACTERS
    : (cell.reading.digits ?? DEFAULT_READING_DIGITS) + (cell.reading.unit?.length ?? 0);
}
