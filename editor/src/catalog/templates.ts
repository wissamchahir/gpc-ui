import { SAVER_DURATION } from "gpc-ui/generator/canvas/screens.ts";
import { DEFAULT_SPLASH_SECONDS } from "gpc-ui/generator/canvas/splash.ts";
import type { JsonObject } from "../document/json.ts";
import { SUB_MENU_LABEL, type ItemKey, type ScreenKey } from "./kinds.ts";

type Identify = (base: string) => string;

const createSwitch = (identify: Identify): JsonObject => ({
  switch: "Switch",
  id: identify("switch"),
});

const PROFILES_REQUIREMENT: JsonObject = { profiles: { count: 3 } };

export const HEART = ["..##.##..", ".#######.", ".#######.", "..#####..", "...###...", "....#...."];

export const ITEM_TEMPLATES: Readonly<Record<ItemKey, (identify: Identify) => JsonObject>> = {
  switch: createSwitch,
  number: (identify) => ({
    number: "Number",
    id: identify("number"),
    minimum: 0,
    maximum: 100,
    default: 50,
  }),
  range: (identify) => ({ range: "Range", id: identify("range"), minimum: 0, maximum: 100 }),
  choice: (identify) => ({ choice: "Choice", id: identify("choice"), options: ["One", "Two"] }),
  multiple: (identify) => ({
    multiple: "Multiple",
    id: identify("multiple"),
    options: ["One", "Two"],
  }),
  action: () => ({ action: "Reset", do: "reset" }),
  menu: (identify) => ({ menu: SUB_MENU_LABEL, items: [createSwitch(identify)] }),
  tabs: (identify) => ({
    tabs: "Tabs",
    pages: [
      { title: "One", items: [createSwitch(identify)] },
      { title: "Two", items: [createSwitch(identify)] },
    ],
  }),
  header: (identify) => ({ header: "Header", items: [createSwitch(identify)] }),
  text: () => ({ text: "Text", body: "Hello" }),
  picture: () => ({ picture: "Picture", pixels: HEART }),
  info: () => ({ info: "Info", value: "info_value" }),
  progress: () => ({ progress: "Progress", value: "progress_value" }),
  graph: () => ({ graph: "Graph", value: "PS5_R2", minimum: 0, maximum: 100 }),
  gauge: (identify) => ({ gauge: "Gauge", id: identify("gauge"), minimum: 0, maximum: 100 }),
  spinner: () => ({ spinner: "Loading" }),
  table: () => ({ table: "Table", columns: ["Gun", "Dmg"], rows: [["AR", "30"]] }),
  dashboard: () => ({ dashboard: "Stats", tiles: [{ label: "Kills", value: "kills" }] }),
  steps: () => ({
    steps: "Steps",
    pages: [
      { title: "One", body: "First" },
      { title: "Two", body: "Then" },
    ],
  }),
  profiles: () => ({ profiles: "Profiles" }),
  profile: () => ({ profile: "Profile" }),
};

export const PAGE_TEMPLATE = (identify: Identify): JsonObject => ({
  title: "Page",
  items: [createSwitch(identify)],
});

export const SCREEN_TEMPLATES: Readonly<Record<ScreenKey, JsonObject>> = {
  splash: { seconds: DEFAULT_SPLASH_SECONDS, parts: [] },
  welcome: { parts: [] },
  status: { parts: [] },
  screenSaver: { after: SAVER_DURATION.fallback, parts: [] },
};

export const FILE_REQUIREMENTS: Readonly<Partial<Record<ItemKey, JsonObject>>> = {
  profiles: PROFILES_REQUIREMENT,
  profile: PROFILES_REQUIREMENT,
};
