import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { play, readLastFrame, areFramesSame } from "../zen-input.ts";

const ROWS = [
  { switch: "Rapid fire", id: "rapid_fire" },
  {
    number: "Fire delay",
    id: "fire_delay",
    minimum: 20,
    maximum: 300,
    step: 5,
    default: 60,
    when: "rapid_fire",
  },
  { switch: "Anti-recoil", id: "anti_recoil", default: true },
  {
    number: "Pull down",
    id: "pull_down",
    minimum: 0,
    maximum: 100,
    default: 30,
    when: "anti_recoil",
  },
  { switch: "Auto sprint", id: "auto_sprint" },
];

const buildFile = (extra: Record<string, unknown>): MenuFile => ({
  name: "Hidden",
  status: false,
  save: false,
  listEnds: "stop",
  menu: { title: "MENU", items: ROWS },
  ...extra,
});

const REMOVE = buildFile({});
const PLACEHOLDER = buildFile({ hidden: "placeholder", placeholder: "dots" });

const STEPS = ["PS5_CROSS", "PS5_DOWN", "PS5_RIGHT", "PS5_DOWN", "PS5_CROSS"] as const;

for (const [name, file] of [
  ["remove", REMOVE],
  ["placeholder", PLACEHOLDER],
] as const) {
  test(`hidden ${name}: the raw library and the stripped script draw the same frames`, () => {
    assert.ok(
      areFramesSame(
        play(boot(generateUnoptimized(file)), STEPS),
        play(boot(generatePreview(file)), STEPS),
      ),
    );
  });
}

test("a removed row leaves the list and a placeholder row keeps its place", () => {
  const walk = ["PS5_DOWN"];
  const off = readLastFrame(generatePreview(REMOVE), walk);
  const on = readLastFrame(generatePreview(REMOVE), ["PS5_CROSS", ...walk]);
  assert.ok(!areFramesSame([off], [on]));
  const kept = readLastFrame(generatePreview(PLACEHOLDER), walk);
  const placed = readLastFrame(generatePreview(PLACEHOLDER), ["PS5_CROSS", ...walk]);
  assert.ok(!areFramesSame([kept], [placed]));
});

test("every placeholder look builds and draws the same as the raw library", () => {
  for (const placeholder of ["arrow", "dots", "dash", "blank"]) {
    const file = buildFile({ hidden: "placeholder", placeholder });
    assert.ok(
      areFramesSame(
        play(boot(generateUnoptimized(file)), STEPS),
        play(boot(generatePreview(file)), STEPS),
      ),
      placeholder,
    );
  }
});

const FOLDS: MenuFile = {
  name: "Folds",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      { header: "Fire", fold: false },
      { switch: "Rapid fire", id: "rapid_fire" },
      { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 60 },
      { header: "Aim", fold: true },
      { switch: "Aim assist", id: "aim_assist" },
      { number: "Strength", id: "strength", minimum: 0, maximum: 10, default: 5 },
      { header: "Misc" },
      { switch: "Auto sprint", id: "auto_sprint" },
    ],
  },
};

test("a folded header hides the rows under it and the cursor never lands on them", () => {
  const closed = readLastFrame(generatePreview(FOLDS), ["PS5_CROSS"]);
  const unfolded = readLastFrame(generatePreview(FOLDS), []);
  assert.ok(!areFramesSame([closed], [unfolded]));
});
