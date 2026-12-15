import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { PROFILE_SETTINGS } from "../sample-menus.ts";

const CODE = "int ping;\nint armed;\nmain { ping = (ping + 37) % 1000; }";

const KINDS: Readonly<Record<string, MenuFile["menu"]["items"]>> = {
  switch: [{ switch: "Rapid fire", id: "rapid_fire" }],
  number: [
    { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 60 },
  ],
  "number with a unit and decimals": [
    {
      number: "Aim speed",
      id: "aim_speed",
      minimum: 0.5,
      maximum: 3,
      default: 1.5,
      step: 0.1,
      decimals: 1,
      unit: "x",
    },
  ],
  "number as a bar": [
    { number: "Pull down", id: "pull_down", minimum: 0, maximum: 100, default: 30, bar: true },
  ],
  "number with the digit editor": [
    {
      number: "Fire count",
      id: "fire_count",
      minimum: 0,
      maximum: 30000,
      default: 1500,
      edit: "digits",
    },
  ],
  "number with negative values": [
    { number: "Trim", id: "trim", minimum: -50, maximum: 50, default: 0 },
  ],
  range: [
    {
      range: "Fire delay",
      id: "fire_delay",
      minimum: 0,
      maximum: 300,
      default: [60, 120],
      gap: 10,
      step: 5,
    },
  ],
  choice: [{ choice: "Jet", id: "jet", options: ["Hydra", "Lazer", "Raiju"] }],
  "choice with a pick list": [
    { choice: "Weapon", id: "weapon", options: ["A", "B", "C", "D", "E", "F", "G"] },
  ],
  several: [
    {
      multiple: "Fire with",
      id: "fire_with",
      options: ["Pistol", "SMG", "Rifle"],
      default: ["SMG"],
    },
  ],
  "a button that runs your code": [{ action: "Calibrate", id: "calibrate" }],
  "a button that resets": [{ action: "Reset all", do: "reset", confirm: "Reset?" }],
  "a button that closes": [{ action: "Close", do: "close" }],
  "a held button": [{ action: "Calibrate", id: "calibrate", hold: true }],
  header: [{ header: "Aim" }, { switch: "Aim assist", id: "aim_assist" }],
  "a header that folds": [
    { header: "Aim", fold: true },
    { switch: "Aim assist", id: "aim_assist" },
  ],
  "an info row": [{ info: "Shots", value: "ping" }],
  "an info row as a bar": [{ info: "Battery", value: "ping", bar: [0, 1000] }],
  "an info row as a switch": [{ info: "Armed", value: "armed", onOff: true }],
  "an info row in a big font": [{ info: "Ping", value: "ping", look: "big" }],
  "an info row as a graph": [
    { info: "Ping", value: "ping", bar: [0, 1000], look: "graph", samples: 16, every: 50 },
  ],
  "a submenu": [{ menu: "Combat", items: [{ switch: "Rapid fire", id: "rapid_fire" }] }],
};

const KINDS_REFUSED_ABOVE_999: ReadonlySet<string> = new Set([
  "number with the digit editor",
  "number with negative values",
]);

function readRefusal(error: unknown): string {
  assert.ok(typeof error === "object" && error !== null && "message" in error);
  return String(error.message);
}

for (const [name, items] of Object.entries(KINDS)) {
  test(`a ${name} row respects the list preview limits`, () => {
    const file: MenuFile = {
      name: "Kind",
      status: false,
      save: false,
      listEnds: "stop",
      menu: { title: "MENU", items: [...items, { switch: "Extra", id: "extra" }] },
      code: CODE,
    };
    try {
      assert.ok(generatePreview(file).length > 0);
    } catch (error) {
      const refusal = readRefusal(error);
      assert.ok(!(error instanceof TypeError), `the engine threw ${refusal}`);
      assert.ok(
        KINDS_REFUSED_ABOVE_999.has(name) && /numbers run from 0 to 999/.test(refusal),
        `the ${name} row was refused for another reason: ${refusal}`,
      );
    }
  });
}

test("a profile row generates a preview", () => {
  const file: MenuFile = {
    name: "Kind",
    status: false,
    listEnds: "stop",
    profiles: PROFILE_SETTINGS,
    save: {},
    menu: {
      title: "MENU",
      items: [{ profile: "Profile" }, { switch: "Rapid fire", id: "rapid_fire" }],
    },
  };
  assert.ok(generatePreview(file).length > 0);
});
