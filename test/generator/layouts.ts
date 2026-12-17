import type { MenuFile } from "../../src/generator/generate/menu-file.ts";

export const MENU_TITLE = "MENU";

export const buildMenuFile = (
  name: string,
  items: MenuFile["menu"]["items"],
  extra: Record<string, unknown> = {},
): MenuFile => ({
  name,
  status: false,
  save: false,
  menu: { title: MENU_TITLE, items },
  ...extra,
});

const buildReferenceFile = (
  items: MenuFile["menu"]["items"],
  drawing?: MenuFile["drawing"],
): MenuFile =>
  buildMenuFile("Reference", items, { listEnds: "stop", ...(drawing ? { drawing } : {}) });

export const RAPID_FIRE = { switch: "Rapid fire", id: "rapid_fire" };

export const RESET_DIALOG = buildReferenceFile([
  RAPID_FIRE,
  { action: "Reset all", do: "reset", confirm: "Reset everything?" },
]);

export const RESTYLED_DIALOG = buildReferenceFile(
  [
    RAPID_FIRE,
    { action: "Reset all", do: "reset", confirm: "Reset all?" },
    { action: "Close", do: "close", confirm: "Close menu?" },
  ],
  {
    dialog: {
      anchor: "bottom",
      background: false,
      invert: true,
      border: 0,
      start: "no",
      wrap: true,
      width: 120,
    },
    question: { align: "center", width: 112 },
    answer: { style: "plain", width: 30, anchor: "bottomRight" },
    picked: { style: "border" },
    message: { anchor: "top", style: "border", width: 0, height: 64, duration: 2000 },
  },
);

export const HOLD_RESET = buildReferenceFile([
  RAPID_FIRE,
  { action: "Reset all", do: "reset", hold: true },
]);

export const RESTYLED_HOLD = buildReferenceFile(
  [
    RAPID_FIRE,
    { action: "Reset all", do: "reset", hold: true },
    { action: "Close", do: "close", hold: true, drawing: { progress: { align: "right" } } },
  ],
  { progress: { height: 0, spacing: 1, border: 1, padding: 1, align: "center", duration: 600 } },
);

const HELP =
  "Hold L2 and press OPTIONS to open the menu. Use the D-pad to move and CROSS to pick. CIRCLE goes back.";

export const TEXT_PAGE = buildReferenceFile([RAPID_FIRE, { text: "How to use", body: HELP }]);

export const RESTYLED_TEXT = buildReferenceFile([
  RAPID_FIRE,
  {
    text: "Help",
    body: HELP,
    screenDrawing: {
      title: { position: "left" },
      text: { border: 1, align: "center", fontSize: "medium" },
    },
  },
]);

const PAGES = [
  { title: "Open", body: "Hold L2 and press OPTIONS." },
  { title: "Move", body: "Use the D-pad to move between rows." },
  { title: "Pick", body: "CROSS picks a row, CIRCLE goes back." },
];

export const STEPS_PAGE = buildReferenceFile([RAPID_FIRE, { steps: "Tutorial", pages: PAGES }]);

export const RESTYLED_STEPS = buildReferenceFile([
  RAPID_FIRE,
  {
    steps: "Tutorial",
    pages: PAGES,
    screenDrawing: {
      title: { shown: false },
      heading: { invert: true, align: "center", padding: 1 },
      page: { border: 1, padding: 0 },
      dots: { anchor: "bottomRight", width: 4, spacing: 2 },
      pager: { anchor: "bottomLeft", width: 60 },
    },
  },
]);

const TAB_PAGES = [
  {
    title: "AIM",
    items: [
      { switch: "Aim assist", id: "aim_assist" },
      { number: "Strength", id: "strength", minimum: 0, maximum: 10, default: 5 },
    ],
  },
  { title: "FIRE", items: [RAPID_FIRE] },
  { title: "MOVE", items: [{ switch: "Auto run", id: "auto_run" }] },
];

export const TABS_PAGE = buildReferenceFile([
  { switch: "Enabled", id: "enabled" },
  { tabs: "Settings", pages: TAB_PAGES },
]);

export const RESTYLED_TABS = buildReferenceFile([
  { switch: "Enabled", id: "enabled" },
  {
    tabs: "Settings",
    pages: TAB_PAGES,
    screenDrawing: { title: { invert: true }, tabs: { wrap: false, padding: 3 } },
  },
]);

const LOGO = [
  "..####....####..",
  ".#....#..#....#.",
  "#..##..##..##..#",
  "#.#..#.##.#..#.#",
  "#.#..#.##.#..#.#",
  "#..##..##..##..#",
  ".#....#..#....#.",
  "..####....####..",
];

export const PICTURE_PAGE = buildReferenceFile([RAPID_FIRE, { picture: "Logo", pixels: LOGO }]);

export const RESTYLED_PICTURE = buildReferenceFile([
  RAPID_FIRE,
  {
    picture: "Logo",
    pixels: LOGO,
    screenDrawing: {
      title: { position: "bottom" },
      picture: { anchor: "right", border: 1, padding: 3, invert: true, spacing: 4 },
    },
  },
]);

const buildFileWithStart = (
  start: Record<string, unknown>,
  drawing?: MenuFile["drawing"],
): MenuFile => ({
  ...buildReferenceFile([RAPID_FIRE], drawing),
  ...start,
});

export const SPLASH_TEXT = buildFileWithStart({
  splash: { seconds: 1, parts: [{ kind: "text", x: 29, y: 27, text: "RAPID FIRE" }] },
});

export const SPLASH_WELCOME = buildFileWithStart({
  splash: { seconds: 0.5, parts: [{ kind: "picture", x: 56, y: 28, pixels: LOGO }] },
  welcome: {
    title: "WELCOME",
    lines: ["Hold L2 and press", "OPTIONS to open."],
    footer: "CROSS to start",
  },
});

export const RESTYLED_START = buildFileWithStart(
  {
    splash: {
      seconds: 1,
      parts: [{ kind: "text", text: "RAPID FIRE", font: "medium", invert: true, x: 9, y: 23 }],
    },
    welcome: { title: "HELLO", lines: ["L2 + OPTIONS", "opens the menu."] },
  },
  {
    welcome: { border: 1, padding: 1, spacing: 4, align: "left" },
    welcomeTitle: { invert: false, align: "left" },
  },
);

export const RESTYLED_INPUT: MenuFile = {
  ...buildReferenceFile([RAPID_FIRE], {
    status: { shown: false },
    sticks: { anchor: "topLeft", style: "numbers", width: 34, height: 24, spacing: 4 },
    triggers: { anchor: "bottomLeft", style: "both", width: 30 },
    buttons: { shown: true, anchor: "bottomRight", width: 8, spacing: 3 },
  }),
  status: {},
};

export const STATUS_INPUT: MenuFile = {
  ...buildReferenceFile([RAPID_FIRE], {
    triggers: { style: "number", labels: true },
    buttons: { shown: true },
  }),
  status: {},
};

export const GRAPH_PAGE = buildReferenceFile([
  RAPID_FIRE,
  {
    graph: "Trigger",
    value: "PS5_R2",
    minimum: 0,
    maximum: 100,
    unit: "%",
    samples: 32,
    every: 100,
  },
]);

export const RESTYLED_GRAPH = buildReferenceFile([
  { number: "Speed", id: "speed", minimum: 0, maximum: 50, step: 5, default: 10 },
  {
    graph: "Speed",
    value: "speed",
    minimum: 0,
    maximum: 50,
    samples: 16,
    every: 200,
    screenDrawing: {
      title: { position: "left" },
      plot: { style: "bars", border: 0, padding: 0, height: 40 },
      reading: { anchor: "topRight", fontSize: "medium" },
    },
  },
]);

export const GUN_ICON = ["........", "#######.", "########", "##.#....", "##......", "........"];
const SHIELD_ICON = [".######.", "########", "########", ".######.", "..####..", "...##..."];
const BOLT_ICON = ["....##..", "...##...", "..####..", "...##...", "..##....", ".##....."];
const CROSS_ICON = ["..##....", "..##....", "######..", "######..", "..##....", "..##...."];
const CLOSE_ICON = ["##....##", ".##..##.", "..####..", "..####..", ".##..##.", "##....##"];

const LOADOUT_ITEMS = [
  { menu: "Rifle", icon: GUN_ICON, items: [{ switch: "Auto", id: "auto" }] },
  { menu: "Armor", icon: SHIELD_ICON, items: [{ switch: "Heavy", id: "heavy" }] },
  { menu: "Speed", icon: BOLT_ICON, items: [{ switch: "Sprint", id: "sprint" }] },
  { menu: "Heal", icon: CROSS_ICON, items: [{ switch: "Auto heal", id: "heal" }] },
  { action: "Close", do: "close", icon: CLOSE_ICON },
];

export const GRID_PAGE = buildReferenceFile([
  RAPID_FIRE,
  {
    menu: "Loadouts",
    grid: true,
    items: LOADOUT_ITEMS,
  },
]);

export const RESTYLED_GRID = buildReferenceFile([
  RAPID_FIRE,
  {
    menu: "Loadouts",
    grid: true,
    screenDrawing: {
      cells: { columns: 3, border: 1, padding: 3, spacing: 3, anchor: "top" },
      caption: { anchor: "bottom", invert: true, padding: 1, align: "left" },
    },
    items: LOADOUT_ITEMS,
  },
]);

const SETTINGS: MenuFile["menu"]["items"] = [
  RAPID_FIRE,
  { number: "Speed", id: "speed", minimum: 0, maximum: 200, step: 25, default: 75 },
  { choice: "Mode", id: "mode", options: ["Hip", "ADS", "Both"], default: "ADS" },
];

const WEAPON_COLUMNS = ["Gun", "Dmg", { title: "Rate", align: "center" }];

export const TABLE_PAGE = buildReferenceFile([
  ...SETTINGS,
  {
    table: "Weapons",
    columns: WEAPON_COLUMNS,
    rows: [
      ["AR", 32, 600],
      ["SMG", 24, 900],
      ["LMG", 40, 550],
      ["Speed", { setting: "speed" }, "-"],
      ["Rapid", { setting: "rapid_fire" }, { setting: "mode" }],
    ],
  },
]);

export const RESTYLED_TABLE = buildReferenceFile([
  ...SETTINGS,
  {
    table: "Weapons",
    columns: WEAPON_COLUMNS,
    rows: [
      ["AR", 32, 600],
      ["SMG", 24, 900],
      ["Rapid", { setting: "rapid_fire" }, { setting: "mode" }],
    ],
    screenDrawing: {
      title: { shown: false },
      header: { invert: true, border: 0, spacing: 1 },
      rows: { border: 1, padding: 4, spacing: 2 },
    },
  },
]);

const TILES = [
  { label: "Rapid", setting: "rapid_fire" },
  { label: "Speed", setting: "speed" },
  { label: "Mode", setting: "mode" },
];

export const DASHBOARD_PAGE = buildReferenceFile([
  ...SETTINGS,
  {
    dashboard: "Status",
    tiles: TILES,
  },
]);

export const RESTYLED_DASHBOARD = buildReferenceFile([
  ...SETTINGS,
  {
    dashboard: "Status",
    tiles: TILES,
    screenDrawing: {
      tiles: { columns: 3, border: 0, invert: true, fontSize: "small", spacing: 1, align: "right" },
      labels: { align: "left", spacing: 2 },
    },
  },
]);
