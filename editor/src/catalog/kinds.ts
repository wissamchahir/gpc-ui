import { menuFileSchema } from "gpc-ui/generator/menu/schema/file.ts";
import { actionSchema } from "gpc-ui/generator/action/schema.ts";
import { choiceSchema } from "gpc-ui/generator/choice/schema.ts";
import { dashboardSchema } from "gpc-ui/generator/dashboard/schema.ts";
import { gaugeSchema } from "gpc-ui/generator/gauge/schema.ts";
import { graphSchema } from "gpc-ui/generator/graph/schema.ts";
import { headerSchema } from "gpc-ui/generator/heading/schema.ts";
import { infoSchema } from "gpc-ui/generator/info/schema.ts";
import { menuSchema } from "gpc-ui/generator/list/schema.ts";
import { pageSchema } from "gpc-ui/generator/menu/schema/page.ts";
import { menuScreenSchema } from "gpc-ui/generator/menu/schema/screen/menu.ts";
import { numberSchema } from "gpc-ui/generator/number/schema.ts";
import { pictureSchema } from "gpc-ui/generator/picture/schema.ts";
import { profileSchema } from "gpc-ui/generator/profiles/row/schema.ts";
import { profilesSchema } from "gpc-ui/generator/profiles/schema.ts";
import { progressSchema } from "gpc-ui/generator/progress/schema.ts";
import { rangeSchema } from "gpc-ui/generator/range/schema.ts";
import { screenSaverSchema } from "gpc-ui/generator/screen-saver/schema.ts";
import { severalSchema } from "gpc-ui/generator/several/schema.ts";
import { spinnerSchema } from "gpc-ui/generator/spinner/schema.ts";
import { splashSchema } from "gpc-ui/generator/splash/schema.ts";
import { statusSchema } from "gpc-ui/generator/status/schema.ts";
import { stepsSchema } from "gpc-ui/generator/steps/schema.ts";
import { switchSchema } from "gpc-ui/generator/switch/schema.ts";
import { tableSchema } from "gpc-ui/generator/table/schema.ts";
import { tabsSchema } from "gpc-ui/generator/tabs/schema.ts";
import { textSchema } from "gpc-ui/generator/text/schema.ts";
import { welcomeSchema } from "gpc-ui/generator/welcome/schema.ts";
import type { z } from "zod";
import { readProperties, type Property } from "./property.ts";

const ITEM_KEYS = [
  "switch",
  "number",
  "range",
  "choice",
  "multiple",
  "menu",
  "tabs",
  "header",
  "action",
  "profiles",
  "profile",
  "text",
  "picture",
  "info",
  "progress",
  "graph",
  "gauge",
  "spinner",
  "table",
  "dashboard",
  "steps",
] as const;

export const SCREEN_KEYS = ["splash", "welcome", "status", "screenSaver"] as const;

export type ItemKey = (typeof ITEM_KEYS)[number];
export type ScreenKey = (typeof SCREEN_KEYS)[number];
export type KindKey = ItemKey | ScreenKey | "script" | "root" | "page";
export type Group = "Screens" | "Settings" | "Navigation" | "Display";
type ChildrenKey = "items" | "pages";

export type Kind = {
  readonly key: KindKey;
  readonly label: string;
  readonly group: Group;
  readonly properties: ReadonlyMap<string, Property>;
  readonly nameKey: string | null;
  readonly childrenKey: ChildrenKey | null;
};

export type ItemKind = Kind & { readonly key: ItemKey };
export type ScreenKind = Kind & { readonly key: ScreenKey };

type KindSource = {
  readonly label: string;
  readonly group: Group;
  readonly schema: z.core.$ZodType;
  readonly childrenKey: ChildrenKey | null;
};

const ITEM_SOURCES: Readonly<Record<ItemKey, KindSource>> = {
  switch: { label: "Switch", group: "Settings", schema: switchSchema, childrenKey: null },
  number: { label: "Number", group: "Settings", schema: numberSchema, childrenKey: null },
  range: { label: "Range", group: "Settings", schema: rangeSchema, childrenKey: null },
  choice: { label: "Choice", group: "Settings", schema: choiceSchema, childrenKey: null },
  multiple: {
    label: "Multiple choice",
    group: "Settings",
    schema: severalSchema,
    childrenKey: null,
  },
  menu: { label: "Sub-menu", group: "Navigation", schema: menuSchema, childrenKey: "items" },
  tabs: { label: "Tabs", group: "Navigation", schema: tabsSchema, childrenKey: "pages" },
  header: { label: "Header", group: "Navigation", schema: headerSchema, childrenKey: "items" },
  action: { label: "Action", group: "Navigation", schema: actionSchema, childrenKey: null },
  profiles: { label: "Profiles", group: "Navigation", schema: profilesSchema, childrenKey: null },
  profile: { label: "Profile", group: "Navigation", schema: profileSchema, childrenKey: null },
  text: { label: "Text", group: "Display", schema: textSchema, childrenKey: null },
  picture: { label: "Picture", group: "Display", schema: pictureSchema, childrenKey: null },
  info: { label: "Info", group: "Display", schema: infoSchema, childrenKey: null },
  progress: { label: "Progress", group: "Display", schema: progressSchema, childrenKey: null },
  graph: { label: "Graph", group: "Display", schema: graphSchema, childrenKey: null },
  gauge: { label: "Gauge", group: "Display", schema: gaugeSchema, childrenKey: null },
  spinner: { label: "Spinner", group: "Display", schema: spinnerSchema, childrenKey: null },
  table: { label: "Table", group: "Display", schema: tableSchema, childrenKey: null },
  dashboard: { label: "Dashboard", group: "Display", schema: dashboardSchema, childrenKey: null },
  steps: { label: "Steps", group: "Display", schema: stepsSchema, childrenKey: null },
};

export const ITEM_KINDS: readonly ItemKind[] = ITEM_KEYS.map((key) => {
  const source = ITEM_SOURCES[key];
  return {
    key,
    label: source.label,
    group: source.group,
    properties: readProperties(source.schema),
    nameKey: key,
    childrenKey: source.childrenKey,
  };
});

const SCREEN_SOURCES: Readonly<
  Record<ScreenKey, { label: string; schema: z.core.$ZodType; nameKey: string | null }>
> = {
  splash: { label: "Splash", schema: splashSchema, nameKey: "text" },
  welcome: { label: "Welcome", schema: welcomeSchema, nameKey: "title" },
  status: { label: "Status", schema: statusSchema, nameKey: null },
  screenSaver: { label: "Screen saver", schema: screenSaverSchema, nameKey: "text" },
};

const createScreenKind = (key: ScreenKey): ScreenKind => {
  const source = SCREEN_SOURCES[key];
  return {
    key,
    label: source.label,
    group: "Screens",
    properties: readProperties(source.schema),
    nameKey: source.nameKey,
    childrenKey: null,
  };
};

export const SCREEN_KIND_BY_KEY: Readonly<Record<ScreenKey, ScreenKind>> = {
  splash: createScreenKind("splash"),
  welcome: createScreenKind("welcome"),
  status: createScreenKind("status"),
  screenSaver: createScreenKind("screenSaver"),
};

export const SCREEN_KINDS: readonly ScreenKind[] = SCREEN_KEYS.map(
  (key) => SCREEN_KIND_BY_KEY[key],
);

export const SCRIPT_KIND: Kind = {
  key: "script",
  label: "Script",
  group: "Screens",
  properties: readProperties(menuFileSchema),
  nameKey: "name",
  childrenKey: null,
};

export const ROOT_MENU_KIND: Kind = {
  key: "root",
  label: "Menu",
  group: "Navigation",
  properties: readProperties(menuScreenSchema),
  nameKey: "title",
  childrenKey: "items",
};

export const PAGE_KIND: Kind = {
  key: "page",
  label: "Page",
  group: "Navigation",
  properties: readProperties(pageSchema),
  nameKey: "title",
  childrenKey: "items",
};

export const ITEM_GROUPS: readonly Group[] = ["Settings", "Navigation", "Display"];

const SETTING_KEYS: ReadonlySet<KindKey> = new Set([
  "switch",
  "number",
  "range",
  "choice",
  "multiple",
]);

export const isSettingKind = (kind: Kind | null): boolean =>
  kind !== null && SETTING_KEYS.has(kind.key);

export const isScreenKey = (key: unknown): key is ScreenKey =>
  SCREEN_KEYS.some((screenKey) => screenKey === key);
