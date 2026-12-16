import { describe } from "../catalog/describe.ts";
import type { KindKey } from "../catalog/kinds.ts";
import { listOptions } from "../catalog/options.ts";
import { isJsonObject, type JsonObject } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { readAt, type Path } from "../document/path.ts";

export type Section = { readonly title: string; readonly keys: readonly string[] };

const SCRIPT_SECTIONS: readonly Section[] = [
  {
    title: "Controls",
    keys: [
      "controller",
      "open",
      "fastStep",
      "editing",
      "rememberCursor",
      "backAtHome",
      "openAt",
      "closeAfter",
      "closeAfterSaves",
      "pageJump",
      "afterPick",
      "afterDigits",
      "confirmStart",
      "controls",
    ],
  },
  {
    title: "Look",
    keys: [
      "text",
      "title",
      "look",
      "values",
      "labels",
      "scrollbar",
      "hidden",
      "placeholder",
      "dimmedLook",
      "listEnds",
      "changedMark",
      "headers",
      "marker",
      "iconSpace",
      "bar",
      "spinnerCorner",
      "holdLook",
    ],
  },
  {
    title: "Messages",
    keys: [
      "hints",
      "rowOptions",
      "toast",
      "saved",
      "dialog",
      "dialogWrap",
      "dialogButtons",
      "words",
    ],
  },
  { title: "Saving", keys: ["saveId", "profiles"] },
];

const MENU_SECTIONS: readonly Section[] = [
  {
    title: "Layout",
    keys: [
      "title",
      "grid",
      "columns",
      "gap",
      "align",
      "paged",
      "pageLabel",
      "selector",
      "carousel",
      "numbered",
    ],
  },
];

const TAIL_SECTIONS: readonly Section[] = [
  { title: "Show when", keys: ["when", "whenHelp", "only", "onlyHelp"] },
  { title: "Help and icon", keys: ["help", "icon"] },
];

const MENU_KINDS: ReadonlySet<KindKey> = new Set(["root", "menu"]);
const GRID_KEYS: ReadonlySet<string> = new Set(["columns", "gap", "align"]);
const DEPENDS_ON: Readonly<Record<string, string>> = {
  whenHelp: "when",
  onlyHelp: "only",
  pageLabel: "paged",
};

function isVisible(kindKey: KindKey, key: string, node: JsonObject | null): boolean {
  if (node?.[key] !== undefined) return true;
  if (MENU_KINDS.has(kindKey) && GRID_KEYS.has(key)) return node?.["grid"] === true;
  const parent = DEPENDS_ON[key];
  if (parent === undefined) return true;
  const parentValue = node?.[parent];
  return parentValue !== undefined && parentValue !== false;
}

function curatedSections(kindKey: KindKey): readonly Section[] {
  if (kindKey === "script") return SCRIPT_SECTIONS;
  return MENU_KINDS.has(kindKey) ? MENU_SECTIONS : [];
}

export function listSections(file: MenuFile, path: Path): readonly Section[] {
  const kind = describe(file, path);
  if (kind === null) return [];
  const value = readAt(file, path);
  const node = isJsonObject(value) ? value : null;
  const available = listOptions(kind)
    .map(([key]) => key)
    .filter((key) => isVisible(kind.key, key, node));
  const curated = curatedSections(kind.key);
  const claimed = new Set([...curated, ...TAIL_SECTIONS].flatMap((section) => section.keys));
  const basics: Section = { title: "Basics", keys: available.filter((key) => !claimed.has(key)) };
  return [basics, ...curated, ...TAIL_SECTIONS]
    .map((section) => ({
      title: section.title,
      keys: section.keys.filter((key) => available.includes(key)),
    }))
    .filter((section) => section.keys.length > 0);
}

export function countSetOptions(file: MenuFile, path: Path, keys: readonly string[]): number {
  const node = readAt(file, path);
  if (!isJsonObject(node)) return 0;
  return keys.filter((key) => node[key] !== undefined).length;
}
