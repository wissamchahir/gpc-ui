import { isPlainObject } from "../../menu/validation/plain-object.ts";
import { SCREEN_OPENERS } from "../../screens/kinds.ts";
import type { MenuFile } from "../../generate/menu-file.ts";

type Source = Record<string, unknown>;

const FILE_KEYS = [
  "editing",
  "labels",
  "changedMark",
  "headers",
  "iconSpace",
  "dimmedLook",
  "dialogButtons",
  "openAt",
  "backAtHome",
  "pageJump",
  "rowOptions",
  "fastStep",
  "afterPick",
  "bar",
  "spinnerCorner",
  "numbered",
  "messages",
  "badges",
  "dividers",
  "screenDrawing",
  "marker",
];
const WELCOME_KEYS = ["look", "font", "titleFont", "once"];
const SPLASH_KEYS = ["font"];
const STATUS_KEYS = ["values", "layout", "title", "dashboard", "sleepAfter", "wakeOn", "divider"];
const PROFILES_KEYS = ["rename", "popup", "afterCopy", "afterRename"];
const TOAST_KEYS = ["frame", "anchor", "font", "icon"];
const ROW_KEYS = ["only", "onlyHelp", "custom"];
const TEXT_KEYS = ["roll", "gap", "columns"];
const SAVE_KEYS_IN_USE = ["on", "load"];
const WORDS_KEYS_IN_USE = ["messages", "whenHelp", "yes", "no"];
const LOOKS = ["label", "underline", "arrow"];
const TABLE_LINES = ["columns", "all"];
const FULL_TOAST = "full";
const AUTOMATIC = "auto";
const RESULT_LOOK = "result";

function deleteEntries(source: Source, isIgnored: (key: string, value: unknown) => boolean): void {
  for (const [key, value] of Object.entries(source)) if (isIgnored(key, value)) delete source[key];
}

function deleteKeys(source: unknown, keys: readonly string[]): void {
  if (isPlainObject(source)) deleteEntries(source, (key) => keys.includes(key));
}

const isListed = (values: readonly string[], candidate: unknown) =>
  values.some((value) => value === candidate);

const listEntries = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const isGrid = (source: Source) => source["grid"] === true || source["carousel"] === true;

const isScreen = (item: Source) =>
  ["tabs", ...SCREEN_OPENERS].some((key) => typeof item[key] === "string");

function cleanScreen(screen: Source): void {
  deleteKeys(screen, ["numbered"]);
  if (screen["text"]) deleteKeys(screen, TEXT_KEYS);
  if (screen["dashboard"])
    deleteEntries(screen, (key, value) => key === "font" && value === AUTOMATIC);
  if (!screen["table"]) return;
  deleteKeys(screen, ["gap"]);
  deleteEntries(screen, (key, value) => key === "lines" && isListed(TABLE_LINES, value));
  for (const column of listEntries(screen["columns"])) deleteKeys(column, ["width"]);
}

function cleanPages(pages: unknown): void {
  for (const page of listEntries(pages)) {
    if (!isPlainObject(page)) continue;
    for (const item of listEntries(page["items"])) cleanItem(item, false);
  }
}

function cleanItem(item: unknown, isInGrid: boolean): void {
  if (!isPlainObject(item)) return;
  deleteKeys(item, ROW_KEYS);
  if (!isInGrid && item["look"] !== RESULT_LOOK) deleteKeys(item, ["icon"]);
  if (isScreen(item)) cleanScreen(item);
  const isChildInGrid = typeof item["header"] === "string" ? isInGrid : isGrid(item);
  for (const child of listEntries(item["items"])) cleanItem(child, isChildInGrid);
  cleanPages(item["pages"]);
}

function cleanRootMenu(menu: unknown): void {
  if (!isPlainObject(menu)) return;
  deleteKeys(menu, "pages" in menu ? ["drawing"] : ["drawing", "screenDrawing"]);
  cleanScreen(menu);
  for (const item of listEntries(menu["items"])) cleanItem(item, isGrid(menu));
  cleanPages(menu["pages"]);
}

function cleanToast(file: Source): void {
  const toast = file["toast"];
  const look = isPlainObject(toast) ? toast["look"] : toast;
  if (look === FULL_TOAST) delete file["toast"];
  else deleteKeys(toast, TOAST_KEYS);
}

function cleanWords(words: unknown): void {
  if (!isPlainObject(words)) return;
  deleteEntries(words, (key) => !WORDS_KEYS_IN_USE.includes(key));
  if (isPlainObject(words["messages"])) words["messages"] = {};
}

function cleanSave(save: unknown): void {
  if (isPlainObject(save)) deleteEntries(save, (key) => !SAVE_KEYS_IN_USE.includes(key));
}

function cleanFile(file: Source): void {
  cleanToast(file);
  deleteEntries(
    file,
    (key, value) =>
      FILE_KEYS.includes(key) ||
      (key === "controller" && value === AUTOMATIC) ||
      (key === "look" && isListed(LOOKS, value)),
  );
  deleteKeys(file["welcome"], WELCOME_KEYS);
  deleteKeys(file["splash"], SPLASH_KEYS);
  deleteKeys(file["status"], STATUS_KEYS);
  deleteKeys(file["profiles"], PROFILES_KEYS);
  cleanSave(file["save"]);
  cleanWords(file["words"]);
  cleanRootMenu(file["menu"]);
}

export function removeIgnoredOptions(file: MenuFile): MenuFile {
  const copy = structuredClone(file);
  if (isPlainObject(copy)) cleanFile(copy);
  return copy;
}
