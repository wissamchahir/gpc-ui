import type { JsonObject } from "../document/json.ts";
import type { ItemKey, ScreenKey } from "./kinds.ts";

type Identify = (base: string) => string;

const HEART = ["..##.##..", ".#######.", ".#######.", "..#####..", "...###...", "....#...."];

export const ITEM_TEMPLATES: Readonly<Record<ItemKey, (identify: Identify) => JsonObject>> = {
  switch: (identify) => ({ switch: "Switch", id: identify("switch") }),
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
  menu: (identify) => ({ menu: "Sub-menu", items: [{ switch: "Switch", id: identify("switch") }] }),
  tabs: (identify) => ({
    tabs: "Tabs",
    pages: [
      { title: "One", items: [{ switch: "Switch", id: identify("switch") }] },
      { title: "Two", items: [{ switch: "Switch", id: identify("switch") }] },
    ],
  }),
  header: () => ({ header: "Header" }),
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
  items: [{ switch: "Switch", id: identify("switch") }],
});

export const SCREEN_TEMPLATES: Readonly<Record<ScreenKey, JsonObject>> = {
  splash: { text: "MY SCRIPT" },
  welcome: { title: "Welcome", lines: ["Have fun"] },
  status: {},
  screenSaver: { after: 60 },
};

export const FILE_REQUIREMENTS: Readonly<Partial<Record<ItemKey, JsonObject>>> = {
  profiles: { profiles: { count: 3 } },
  profile: { profiles: { count: 3 } },
};
