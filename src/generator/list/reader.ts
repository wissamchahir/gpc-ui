import type { Screen, ParsedScreenKind } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader, ScreenSlot } from "../menu/reader.ts";
import { readScreenTitle, reserveScreen } from "../menu/reader.ts";
import type { Item } from "../menu/schema/items.ts";
import type { ScreenOptions } from "../menu/schema/screen/options.ts";
import { fillScreen } from "../menu/screens/fill-screen.ts";
import { readCarousel } from "../carousel/reader.ts";
import { readGridLayout } from "../grid/reader.ts";
import { readPaged } from "../paged/reader.ts";
import { readSelector } from "../selector/reader.ts";
import type { Path } from "../menu/problem.ts";

export function readMenuItem(
  reader: Reader,
  item: ItemOf<"menu">,
  screen: Screen,
  where: Path,
): void {
  const label = item.menu;
  const target = addMenuScreen(reader, item, {
    title: readScreenTitle(item, label),
    where,
  });
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "menu"],
  });
}

type ListScreenKind = Extract<ParsedScreenKind, "list" | "grid" | "carousel">;

type MenuScreenOptions = Pick<
  ScreenOptions,
  | "grid"
  | "numbered"
  | "carousel"
  | "columns"
  | "gap"
  | "align"
  | "paged"
  | "pageLabel"
  | "selector"
> & { items?: Item[] | undefined };

interface MenuScreenNames {
  title: string;
  where: Path;
}

function readListScreenKind(
  reader: Reader,
  options: MenuScreenOptions,
  where: Path,
): ListScreenKind {
  const isCarousel = readCarousel(reader, options, where);
  if (options.grid === true) return "grid";
  return isCarousel ? "carousel" : "list";
}

export function addMenuScreen(
  reader: Reader,
  options: MenuScreenOptions,
  { title, where }: MenuScreenNames,
): ScreenSlot {
  const slot = reserveScreen(reader, title, where, readListScreenKind(reader, options, where));
  fillScreen(reader, { items: options.items, where, slot });
  slot.screen.isNumbered = options.numbered === true && options.grid !== true;
  readGridLayout(reader, options, slot.screen, where);
  readPaged(reader, options, slot.screen, where);
  readSelector(reader, options, slot.screen, where);
  return slot;
}
