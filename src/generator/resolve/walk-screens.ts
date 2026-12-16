import { PICK_FROM } from "../menu/limits.ts";
import { MenuError } from "../menu/error.ts";
import type { Path } from "../menu/problem.ts";
import { flattenGroups, locateGroupItems } from "../menu/screens/groups.ts";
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
  paths: Path[];
  path: Path;
  lookPath: Path | null;
  sourcePath: Path;
  chain: LookChain;
  parent: number;
  returnRow: number;
  reserved?: boolean;
}
interface Walk {
  readonly screens: Walked[];
  readonly editor: number;
}

const MISSING_ITEM_PATH_MESSAGE = "a walked screen has an item without a path";
export const SCREEN_DRAWING_KEY = "screenDrawing";
const ROOT_PATH = ["menu"];
const ROOT_LOOK_PATH = ["drawing"];

const flattenLocated = (items: DrawingItem[], path: Path) => ({
  items: flattenGroups(items),
  paths: locateGroupItems(items, path).map((located) => located.path),
});

const createPlaceholder = (
  chain: LookChain,
  parent: number,
  returnRow: number,
  path: Path,
): Walked => ({
  source: null,
  tab: -1,
  title: "",
  items: [],
  paths: [],
  path,
  lookPath: null,
  sourcePath: path,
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
  itemPath: Path,
  pages: Page[],
  index: number,
  row: number,
  chain: LookChain,
) => {
  const pageScreens = pages.map((page, tab) => {
    const pagePath = [...itemPath, "pages", tab];
    const pageScreen: Walked = {
      source: item,
      tab,
      title: String(page.title ?? ""),
      ...flattenLocated(page.items ?? [], [...pagePath, "items"]),
      path: pagePath,
      lookPath: [...pagePath, SCREEN_DRAWING_KEY],
      sourcePath: itemPath,
      chain: [...chain, item.screenDrawing, page.screenDrawing],
      parent: index,
      returnRow: row,
    };
    walk.screens.push(pageScreen);
    return { pageScreen, pageIndex: walk.screens.length - 1 };
  });
  for (const { pageScreen, pageIndex } of pageScreens) visitItems(walk, pageIndex, pageScreen);
};

const visitOpener = (
  walk: Walk,
  item: DrawingItem,
  itemPath: Path,
  index: number,
  row: number,
  chain: LookChain,
) => {
  const opener = SCREEN_OPENERS.find((key) => typeof item[key] === "string");
  if (opener === undefined && item.screenDrawing !== undefined)
    throw new MenuError([
      {
        path: [...itemPath, SCREEN_DRAWING_KEY],
        message: "This look only applies to a row that opens a screen. Take it out.",
      },
    ]);
  const title = opener === undefined ? undefined : item[opener];
  if (typeof title === "string")
    visit(
      walk,
      { source: item, path: itemPath, lookPath: [...itemPath, SCREEN_DRAWING_KEY] },
      { title, items: item.items ?? [] },
      [...chain, item.screenDrawing],
      index,
      row,
    );
};

const visitRow = (
  walk: Walk,
  index: number,
  item: DrawingItem,
  itemPath: Path,
  row: number,
  chain: LookChain,
) => {
  if (walk.screens.length === walk.editor)
    walk.screens.push(createPlaceholder(chain, index, row, itemPath));
  if (typeof item["tabs"] === "string" && Array.isArray(item["pages"])) {
    const pages: Page[] = item["pages"];
    visitPages(walk, item, itemPath, pages, index, row, chain);
    return;
  }
  if (isReservedRow(item)) {
    walk.screens.push({ ...createPlaceholder(chain, index, row, itemPath), reserved: true });
    return;
  }
  visitOpener(walk, item, itemPath, index, row, chain);
};

const visitItems = (walk: Walk, index: number, screen: Walked) => {
  screen.items.forEach((item, row) => {
    const itemPath = screen.paths[row];
    if (itemPath === undefined) throw new Error(MISSING_ITEM_PATH_MESSAGE);
    visitRow(walk, index, item, itemPath, row, screen.chain);
  });
};

interface Opener {
  readonly source: DrawingItem | null;
  readonly path: Path;
  readonly lookPath: Path;
}

const visit = (
  walk: Walk,
  opener: Opener,
  content: { title: string; items: DrawingItem[] },
  chain: LookChain,
  parent: number,
  returnRow: number,
) => {
  const index = walk.screens.length;
  const screen: Walked = {
    source: opener.source,
    tab: -1,
    title: content.title,
    ...flattenLocated(content.items, [...opener.path, "items"]),
    path: opener.path,
    lookPath: opener.lookPath,
    sourcePath: opener.path,
    chain,
    parent,
    returnRow,
  };
  walk.screens.push(screen);
  visitItems(walk, index, screen);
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
    topPages.forEach((page, tab) => {
      const pagePath = [...ROOT_PATH, "pages", tab];
      walk.screens.push({
        source,
        tab,
        title: String(page.title ?? ""),
        ...flattenLocated(page.items ?? [], [...pagePath, "items"]),
        path: pagePath,
        lookPath: [...pagePath, SCREEN_DRAWING_KEY],
        sourcePath: ROOT_PATH,
        chain: [given, file.drawing, source.screenDrawing, page.screenDrawing],
        parent: tab,
        returnRow: 0,
      });
    });
    [...walk.screens].forEach((screen, tab) => visitItems(walk, tab, screen));
    return walk.screens;
  }
  visit(
    walk,
    { source: null, path: ROOT_PATH, lookPath: ROOT_LOOK_PATH },
    file.menu,
    [given, file.drawing],
    0,
    0,
  );
  return walk.screens;
}
