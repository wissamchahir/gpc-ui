import type { MenuFile } from "../../src/generator/generate/menu-file.ts";

export const PROFILE_SETTINGS = { count: 2, names: ["Ranked", "Casual"] } as const;

const buildFile = (
  title: string,
  items: MenuFile["menu"]["items"],
  drawing?: MenuFile["drawing"],
): MenuFile => ({
  name: "Reference",
  status: false,
  save: false,
  listEnds: "stop",
  menu: { title, items },
  ...(drawing ? { drawing } : {}),
});

export const ONE_SWITCH = buildFile("MENU", [{ switch: "Rapid fire", id: "rapid_fire" }]);

export const SWITCH_NUMBER_CHOICE = buildFile("MENU", [
  { switch: "Rapid fire", id: "rapid_fire" },
  { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 60 },
  { choice: "Profile", id: "profile", options: ["Ranked", "Casual", "Custom"] },
]);

const buildSubmenuItems = (): MenuFile["menu"]["items"] => [
  { choice: "Profile", id: "profile", options: ["Ranked", "Casual"] },
  {
    menu: "Combat",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 60 },
      { switch: "Anti-recoil", id: "anti_recoil", default: true },
      { number: "Pull down", id: "pull_down", minimum: 0, maximum: 100, default: 30 },
    ],
  },
  {
    menu: "Movement",
    items: [
      { switch: "Slide cancel", id: "slide_cancel" },
      { switch: "Auto sprint", id: "auto_sprint", default: true },
    ],
  },
];

export const TWO_SUBMENUS = buildFile("MAIN MENU", buildSubmenuItems());

export const EVERY_KIND: MenuFile = {
  name: "Kinds",
  status: false,
  save: false,
  listEnds: "stop",
  hidden: "dimmed",
  drawing: { hint: { shown: true }, legend: { shown: true } },
  code: [
    "int battery_level = 40;",
    "int ping;",
    "int shots = 7;",
    "int armed = 1;",
    "int calibrated;",
    "main {",
    "    ping = (ping + 7) % 100;",
    "    if (event_press(PS5_SQUARE)) shots = shots + 1;",
    "    if (menu_action == ACTION_CALIBRATE) calibrated = calibrated + 1;",
    "    if (get_ival(PS5_TRIANGLE)) {",
    "        set_val(PS5_L3, setting[RAPID_FIRE]);",
    "        set_val(PS5_R3, setting[FIRE_DELAY]);",
    "        set_val(PS5_L2, calibrated);",
    "    }",
    "}",
  ],
  menu: {
    title: "MENU",
    items: [
      { header: "Fire" },
      { switch: "Rapid fire", id: "rapid_fire", help: "Hold to fire" },
      {
        number: "Fire delay",
        id: "fire_delay",
        minimum: 20,
        maximum: 300,
        step: 5,
        default: 60,
        when: "rapid_fire",
        whenHelp: "Needs rapid fire",
      },
      { info: "Battery", value: "battery_level", bar: [0, 100] },
      { info: "Shots", value: "shots" },
      { info: "Armed", value: "armed", onOff: true },
      { number: "Pull down", id: "pull_down", minimum: 0, maximum: 100, default: 30, bar: true },
      {
        range: "Fire range",
        id: "fire_range",
        minimum: 0,
        maximum: 300,
        default: [60, 120],
        gap: 10,
        step: 5,
      },
      {
        multiple: "Fire with",
        id: "fire_with",
        options: ["Pistol", "SMG", "Rifle"],
        default: ["SMG"],
      },
      {
        info: "Ping",
        value: "ping",
        bar: [0, 100],
        look: "graph",
        samples: 16,
        every: 50,
      },
      {
        menu: "Readings",
        items: [
          { info: "Ping now", value: "ping", look: "big" },
          { action: "Close menu", do: "close" },
        ],
        screenDrawing: { hint: { shown: false }, legend: { shown: false } },
      },
      { action: "Calibrate", id: "calibrate" },
      { action: "Reset all", do: "reset", confirm: "Reset?", then: "home" },
      { action: "Close", do: "close" },
    ],
  },
};
