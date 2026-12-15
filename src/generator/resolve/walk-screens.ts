import { PICK_FROM } from "../menu/limits.ts";
import { flattenGroups } from "../menu/screens/groups.ts";
import { SCREEN_OPENERS } from "../screens/kinds.ts";
import type { Look } from "../options/catalog.ts";
import type { DrawingItem, MenuFile } from "../generate/menu-file.ts";

type LookChain = (Look | undefined)[];
interface Page {
  title?: string;
  items?: DrawingItem[];
  screenDrawing?: Look;
}
export interface Walked {
  source: DrawingItem | null;
  tab: number;
  title: string;
  items: DrawingItem[];
  chain: LookChain;
  parent: number;
  returnRow: number;
  reserved?: boolean;
}
interface Walk {
  readonly screens: Walked[];
  readonly editor: number;
}

const createPlaceholder = (chain: LookChain, parent: number, returnRow: number): Walked => ({
  source: null,
  tab: -1,
  title: "",
  items: [],
  chain,
  parent,
  returnRow,
});

const isReservedRow = (item: DrawingItem) => {
  const optionCount = Array.isArray(item["options"]) ? item["options"].length : 0;
  return (
    typeof item["multiple"] === "string" ||
    (typeof item["choice"] === "string" &&
      (item["pick"] === "list" || (item["pick"] === undefined && optionCount >= PICK_FROM)))
  );
};

const visitPages = (
  walk: Walk,
  item: DrawingItem,
  pages: Page[],
  index: number,
  row: number,
  chain: LookChain,
) => {
  const pageScreens = pages.map((page, tab) => {
    const pageScreen: Walked = {
      source: item,
      tab,
      title: String(page.title ?? ""),
      items: flattenGroups(page.items ?? []),
      chain: [...chain, item.screenDrawing, page.screenDrawing],
      parent: index,
      returnRow: row,
    };
    walk.screens.push(pageScreen);
    return { pageScreen, pageIndex: walk.screens.length - 1 };
  });
  for (const { pageScreen, pageIndex } of pageScreens)
    visitItems(walk, pageIndex, pageScreen.items, pageScreen.chain);
};

const visitOpener = (
  walk: Walk,
  item: DrawingItem,
  index: number,
  row: number,
  chain: LookChain,
) => {
  const opener = SCREEN_OPENERS.find((key) => typeof item[key] === "string");
  if (opener === undefined && item.screenDrawing !== undefined)
    throw new Error(`Row ${row + 1}: "screenDrawing" needs a row that opens a screen.`);
  const title = opener === undefined ? undefined : item[opener];
  if (typeof title === "string")
    visit(walk, item, title, item.items ?? [], [...chain, item.screenDrawing], index, row);
};

const visitRow = (walk: Walk, index: number, item: DrawingItem, row: number, chain: LookChain) => {
  if (walk.screens.length === walk.editor) walk.screens.push(createPlaceholder(chain, index, row));
  if (typeof item["tabs"] === "string" && Array.isArray(item["pages"])) {
    const pages: Page[] = item["pages"];
    visitPages(walk, item, pages, index, row, chain);
    return;
  }
  if (isReservedRow(item)) {
    walk.screens.push({ ...createPlaceholder(chain, index, row), reserved: true });
    return;
  }
  visitOpener(walk, item, index, row, chain);
};

const visitItems = (walk: Walk, index: number, items: DrawingItem[], chain: LookChain) => {
  items.forEach((item, row) => visitRow(walk, index, item, row, chain));
};

const visit = (
  walk: Walk,
  source: DrawingItem | null,
  title: string,
  items: DrawingItem[],
  chain: LookChain,
  parent: number,
  returnRow: number,
) => {
  const index = walk.screens.length;
  const flat = flattenGroups(items);
  walk.screens.push({ source, tab: -1, title, items: flat, chain, parent, returnRow });
  visitItems(walk, index, flat, chain);
};

const readTopPages = (file: MenuFile): Page[] | null => {
  if (!("pages" in file.menu) || !Array.isArray(file.menu.pages)) return null;
  const pages: Page[] = file.menu.pages;
  return pages;
};

export function walkScreens(file: MenuFile, editor: number, menuDefaults: Look): Walked[] {
  const walk: Walk = { screens: [], editor };
  const isExplained = /"help":"/.test(JSON.stringify(file.menu));
  const given: Look = {
    ...menuDefaults,
    ...(file["hints"] === true ? { legend: { shown: true } } : {}),
    ...(isExplained ? { hint: { shown: true } } : {}),
  };
  const topPages = readTopPages(file);
  if (topPages) {
    const source: DrawingItem = file.menu;
    topPages.forEach((page, tab) =>
      walk.screens.push({
        source,
        tab,
        title: String(page.title ?? ""),
        items: flattenGroups(page.items ?? []),
        chain: [given, file.drawing, source.screenDrawing, page.screenDrawing],
        parent: tab,
        returnRow: 0,
      }),
    );
    [...walk.screens].forEach(({ items, chain }, tab) => visitItems(walk, tab, items, chain));
    return walk.screens;
  }
  visit(walk, null, file.menu.title, file.menu.items, [given, file.drawing], 0, 0);
  return walk.screens;
}
