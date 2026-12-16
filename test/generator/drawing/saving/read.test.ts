import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import { readResolvedMenu } from "../../../../src/generator/resolve/read.ts";
import type { MenuFile, DrawingItem } from "../../../../src/generator/generate/menu-file.ts";
import { open } from "../../zen-input.ts";
import {
  CIRCLE,
  CROSS,
  DOWN,
  REOPEN_STEPS,
  RIGHT,
  startZen,
  UP,
  testStrippedFrames,
  readMenuFlag,
} from "../../frames.ts";
import type { Case } from "../../frames.ts";
import { MENU_TITLE, TABS_PAGE } from "../../layouts.ts";

const CLOSE_AFTER_SECONDS = 30;
const RAPID = { switch: "Rapid", id: "rapid" };
const PROFILES = { count: 2, names: ["Red", "Blue"] };
const buildMenu = (items: DrawingItem[], extra: Record<string, unknown> = {}): MenuFile => ({
  name: "Demo",
  status: false,
  menu: { title: MENU_TITLE, items },
  ...extra,
});
const PROFILE_LIST = buildMenu([{ profiles: "Slots" }], {
  profiles: PROFILES,
  closeAfter: CLOSE_AFTER_SECONDS,
});
const PROFILE_ROW = buildMenu([{ profile: "Mode" }], {
  profiles: PROFILES,
  closeAfter: CLOSE_AFTER_SECONDS,
  saved: { on: ["profile"], milliseconds: 500 },
});
const CONFIRMATION = buildMenu([RAPID], {
  closeAfter: 2,
  closeAfterSaves: false,
  saved: { show: "screen", then: "home", milliseconds: 1234 },
});
const CASES: readonly Case[] = [
  {
    name: "profile-list",
    file: PROFILE_LIST,
    steps: [CROSS, DOWN, CROSS, CIRCLE, CROSS, UP, CROSS, CIRCLE],
  },
  { name: "profile-row", file: PROFILE_ROW, steps: [RIGHT, 600, RIGHT, 600, CIRCLE] },
  {
    name: "saved-screen",
    file: CONFIRMATION,
    steps: [CROSS, CIRCLE, 500, 800, CIRCLE, ...REOPEN_STEPS, CROSS, 2100],
  },
];

testStrippedFrames(CASES);

test("idle close waits for release and saves after 30 seconds", () => {
  const zen = startZen(buildMenu([RAPID], { closeAfter: CLOSE_AFTER_SECONDS }));
  zen.tap(CROSS);
  zen.press(RIGHT);
  zen.run(31000);
  assert.equal(readMenuFlag(zen), 1);
  zen.release(RIGHT);
  zen.run(29800);
  assert.equal(readMenuFlag(zen), 1);
  zen.run(300);
  assert.equal(readMenuFlag(zen), 0);
  assert.ok(zen.pvarWrites.length);
  assert.ok(zen.readScreenText().includes("Saved"));
});

test("a held page button keeps a menu with tabs open, and only tabs pay for it", () => {
  const zen = startZen({ ...TABS_PAGE, closeAfter: CLOSE_AFTER_SECONDS });
  zen.tap(DOWN);
  zen.tap(CROSS);
  zen.press("PS5_R1");
  zen.run(31000);
  assert.equal(readMenuFlag(zen), 1);
  zen.release("PS5_R1");
  zen.run(30100);
  assert.equal(readMenuFlag(zen), 0);
});

test("a menu without closeAfter behaves like closeAfter set to zero", () => {
  const script = generatePreview(buildMenu([RAPID]));
  assert.equal(script, generatePreview(buildMenu([RAPID], { closeAfter: 0 })));
});

test("idle close can leave changes unsaved until the next manual close", () => {
  const zen = startZen(CONFIRMATION);
  zen.tap(CROSS);
  zen.run(2200);
  assert.equal(readMenuFlag(zen), 0);
  assert.equal(zen.pvarWrites.length, 0);
  open(zen);
  zen.tap(CIRCLE);
  assert.ok(zen.pvarWrites.length);
  assert.deepEqual(zen.readScreenText(), ["Saved"]);
  zen.tap(DOWN);
  assert.ok(zen.readScreenText().includes("ON"));
});

test("zero disables idle close and custom save durations clear even without status", () => {
  const zen = startZen(
    buildMenu([RAPID], { closeAfter: 0, saved: { text: "Stored", milliseconds: 500 } }),
  );
  zen.tap(CROSS);
  zen.run(31000);
  assert.equal(readMenuFlag(zen), 1);
  zen.tap(CIRCLE);
  zen.run(300);
  assert.ok(zen.readScreenText().includes("Stored"));
  zen.run(300);
  assert.deepEqual(zen.readScreenText(), []);
});

test("profile lists switch banks, track the active profile and return from the edit target", () => {
  const file = buildMenu(
    [
      { profiles: "Slots", edit: "tools" },
      { menu: "Tools", id: "tools", items: [RAPID] },
    ],
    { profiles: PROFILES },
  );
  const zen = startZen(file);
  for (const button of [CROSS, DOWN, "PS5_SQUARE", CROSS, CIRCLE]) zen.tap(button);
  assert.ok(zen.readScreenText().includes("SLOTS"));
  for (const button of [UP, "PS5_SQUARE"]) zen.tap(button);
  assert.ok(zen.readScreenText().includes("OFF"));
  for (const button of [CIRCLE, DOWN, "PS5_SQUARE"]) zen.tap(button);
  assert.ok(zen.readScreenText().includes("ON"));
});

test("a trailing unsupported screen is refused", () => {
  assert.throws(
    () => generatePreview(buildMenu([RAPID, { custom: "Radar", id: "radar" }])),
    /This item has no kind/,
  );
});

test("the old button bar is refused", () => {
  const file = buildMenu([RAPID]);
  const buttons = { square: { do: "reset" }, triangle: { do: "close" } };
  const menu = { ...file.menu, buttons };
  assert.throws(() => readResolvedMenu({ ...file, menu }), /The button bar is no longer drawn/);
});
