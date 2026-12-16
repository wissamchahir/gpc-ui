import {
  resolveLook,
  findLookValue,
  TITLE_POSITIONS,
  validateLook,
} from "../../options/catalog.ts";
import type { ItemModel, ScreenModel } from "../../resolve/model.ts";
import { SCREEN_DRAWING_KEY, type Walked } from "../../resolve/walk-screens.ts";
import { MISSING_INFO_MESSAGE, readRow } from "../rows/read.ts";
import type { ModelScreen, ReaderState } from "../state.ts";
import { requireOption } from "../require-option.ts";
import type { ScreenContext } from "./context.ts";
import type { Look } from "../../options/catalog.ts";
import { MenuError } from "../../menu/error.ts";
import type { Path } from "../../menu/problem.ts";
import type { DrawingItem } from "../../generate/menu-file.ts";

const DEFAULT_KEYS: Record<string, string> = {
  "cells.columns": "columns",
  "cells.spacing": "gap",
  "cells.anchor": "align",
  "text.align": "align",
  "rows.fontSize": "font",
  "rows.padding": "padding",
  "tiles.columns": "columns",
  "tiles.border": "frame",
  "tiles.align": "align",
  "tiles.fontSize": "font",
  "tiles.spacing": "gap",
  "screen.padding": "padding",
};

export function readScreen(
  state: ReaderState,
  walkedScreen: Walked,
  screenIndex: number,
  screen: ModelScreen,
) {
  const { model, screens } = state;
  checkScreenLooks(state, walkedScreen, screenIndex);
  const defaults = readScreenDefaults(
    walkedScreen.source ?? (screenIndex === 0 ? state.file.menu : {}),
    walkedScreen.sourcePath,
  );
  if (
    screen.rows.some((row) => {
      if (row.kind !== "info") return false;
      const info = model.infos[row.argument];
      if (info === undefined) throw new Error(MISSING_INFO_MESSAGE);
      return info.big?.font === "medium";
    })
  )
    defaults["big"] = { fontSize: "medium" };
  const drawnScreen: ScreenModel = {
    title: screenIndex === model.editorScreens.digits ? walkedScreen.title : screen.title,
    parent: walkedScreen.parent,
    returnRow: walkedScreen.returnRow,
    first: 0,
    count: screen.kind === "panel" ? countPanels(walkedScreen.source) : screen.rows.length,
    look: resolveLook("screen", buildScreenChain(walkedScreen, defaults)),
    kind: readScreenKind(screen, walkedScreen),
    lines: screen.lines,
    source: walkedScreen.source,
    tab: walkedScreen.tab,
  };
  screens.push(drawnScreen);
  adjustScreenLook(drawnScreen, screen, walkedScreen, defaults);
  const items: ItemModel[] = [];
  state.grouped.push(items);
  const indent = Number(
    resolveLook("screen", buildScreenChain(walkedScreen, defaults)).get(
      requireOption("list", "indent"),
    ) ?? 0,
  );
  const context: ScreenContext = {
    state,
    walkedScreen,
    screen,
    indent,
    rowState: {
      items,
      foldOf: new Map(),
      foldOver: 0,
      sourceIndex: 0,
      radioChoice: null,
      lastSource: {},
    },
  };
  for (const row of screen.rows) readRow(context, row);
}

function adjustScreenLook(
  drawnScreen: ScreenModel,
  screen: ModelScreen,
  walkedScreen: Walked,
  defaults: Look,
) {
  if (!screen.title && walkedScreen.tab < 0)
    drawnScreen.look.set(requireOption("title", "shown"), 0);
  if (
    walkedScreen.tab >= 0 &&
    findLookValue("tabs", "position", buildScreenChain(walkedScreen, defaults)) === "bottom"
  )
    drawnScreen.look.set(requireOption("title", "position"), TITLE_POSITIONS.indexOf("bottom"));
}

const buildScreenChain = (walkedScreen: Walked, defaults: Look) => [
  walkedScreen.chain[0],
  defaults,
  ...walkedScreen.chain.slice(1),
];

function checkScreenLooks(state: ReaderState, walkedScreen: Walked, screenIndex: number) {
  const { chain, lookPath, sourcePath, tab } = walkedScreen;
  if (lookPath === null) return;
  state.problems.push(
    ...validateLook(chain[chain.length - 1], screenIndex === 0 ? "menu" : "screen", lookPath),
  );
  if (tab === 0)
    state.problems.push(
      ...validateLook(chain[chain.length - 2], "screen", [...sourcePath, SCREEN_DRAWING_KEY]),
    );
}

const countPanels = (source: DrawingItem | null) => {
  if (source && Array.isArray(source["rows"])) return source["rows"].length;
  if (source && Array.isArray(source["tiles"])) return source["tiles"].length;
  return 0;
};

function readGridDefaults(source: DrawingItem): Look {
  if (source["grid"] !== true) return {};
  const cells: Look[string] = {};
  if (typeof source["columns"] === "number") cells["columns"] = source["columns"];
  if (typeof source["gap"] === "number") cells["spacing"] = source["gap"];
  if (typeof source["align"] === "string") cells["anchor"] = source["align"];
  return { cells };
}

function readTextDefaults(source: DrawingItem): Look {
  if (source["text"] && typeof source["align"] === "string")
    return { text: { align: source["align"] } };
  return {};
}

function readTitleDefaults(source: DrawingItem): Look {
  const look: Look = {};
  if (typeof source["picture"] === "string" && source["full"] === true)
    look["title"] = { shown: false };
  if (source["paged"] === true) look["title"] = { shown: false };
  if (source["gauge"] && source["labelPosition"])
    look["title"] = { position: source["labelPosition"] === "below" ? "bottom" : "top" };
  return look;
}

function readTableDefaults(source: DrawingItem): Look {
  if (!source["table"]) return {};
  const rows: Look[string] = {};
  const header: Look[string] = {};
  if (source["header"] === false) header["shown"] = false;
  if (typeof source["font"] === "string") rows["fontSize"] = source["font"];
  if (typeof source["padding"] === "number") rows["padding"] = source["padding"];
  if (source["lines"] !== undefined) {
    header["border"] = source["lines"] === "none" ? 0 : 1;
    rows["border"] = source["lines"] === "rows" ? 1 : 0;
  }
  return { rows, header };
}

function readDashboardDefaults(source: DrawingItem): Look {
  if (!source["dashboard"]) return {};
  const look: Look = {};
  const tiles: Look[string] = {};
  if (typeof source["columns"] === "number") tiles["columns"] = source["columns"];
  if (typeof source["frame"] === "boolean") tiles["border"] = source["frame"] ? 1 : 0;
  if (typeof source["align"] === "string") tiles["align"] = source["align"];
  if (typeof source["font"] === "string") {
    tiles["fontSize"] = source["font"];
    look["labels"] = { fontSize: "small" };
  }
  if (typeof source["gap"] === "number") tiles["spacing"] = source["gap"];
  if (typeof source["padding"] === "number") look["screen"] = { padding: source["padding"] };
  look["tiles"] = tiles;
  return look;
}

function readScreenDefaults(source: DrawingItem, sourcePath: Path): Look {
  const look: Look = {
    ...readGridDefaults(source),
    ...readTextDefaults(source),
    ...readTitleDefaults(source),
    ...readTableDefaults(source),
    ...readDashboardDefaults(source),
  };
  const problems = validateLook(look, "screen", []).map(({ path, message }) => {
    const key = DEFAULT_KEYS[path.join(".")];
    return { path: key === undefined ? sourcePath : [...sourcePath, key], message };
  });
  if (problems.length > 0) throw new MenuError(problems);
  return look;
}

function readScreenKind(screen: ModelScreen, walkedScreen: Walked) {
  if (screen.kind !== "panel") return screen.kind;
  return walkedScreen.source && "table" in walkedScreen.source ? "table" : "dashboard";
}
