import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { createStorage } from "../../../src/simulator/index.ts";
import type { Storage, Zen } from "../../../src/simulator/index.ts";
import { boot } from "../../simulator/boot.ts";
import { open, tapButtons, readOutputsWhileHeld } from "../zen-input.ts";
import { PROFILE_SETTINGS } from "../sample-menus.ts";

const SETTING_OUTPUTS = ["PS5_L3", "PS5_R3", "PS5_TOUCH"] as const;
const EXTRA_NUMBER = { number: "Extra", id: "extra", minimum: 5, maximum: 9, default: 7 } as const;
const READ_EXTRA_CODE = "main { if (get_ival(PS5_SQUARE)) set_val(PS5_SHARE, setting[EXTRA]); }";

const READ_SETTINGS_CODE = `main {
    if (get_ival(PS5_SQUARE)) {
        set_val(PS5_L3, setting[RAPID_FIRE]);
        set_val(PS5_R3, setting[FIRE_DELAY]);
        set_val(PS5_TOUCH, setting[MODE]);
    }
}`;

const buildItems = (): MenuFile["menu"]["items"] => [
  { switch: "Rapid fire", id: "rapid_fire" },
  { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 60 },
  { choice: "Mode", id: "mode", options: ["A", "B", "C"], default: "B" },
];

const buildFile = (extra: Record<string, unknown> = {}, rows = buildItems()): MenuFile => ({
  name: "Saving",
  status: false,
  code: READ_SETTINGS_CODE,
  menu: { title: "MENU", items: rows },
  ...extra,
});

const startZen = (script: string, storage: Storage) => boot(script, { storage });

const readSettings = (zen: Zen) => readOutputsWhileHeld(zen, "PS5_SQUARE", SETTING_OUTPUTS);

test('with "save": false a menu reads and writes no saved memory', () => {
  const storage = createStorage();
  const saved = startZen(generatePreview(buildFile({ save: {} })), storage);
  open(saved);
  tapButtons(saved, "PS5_CROSS", "PS5_CIRCLE");
  assert.ok(storage.spvar.size > 0);
  const zen = startZen(generatePreview(buildFile({ save: false })), storage);
  assert.deepEqual(readSettings(zen), [0, 60, 1]);
  open(zen);
  tapButtons(zen, "PS5_CROSS", "PS5_CIRCLE");
  assert.equal(zen.pvarWrites.length, 0);
});

test("saving on close keeps the changes, and a restart loads them", () => {
  const storage = createStorage();
  const script = generatePreview(buildFile({ save: {} }));
  const first = startZen(script, storage);
  open(first);
  tapButtons(first, "PS5_CROSS", "PS5_DOWN", "PS5_RIGHT", "PS5_RIGHT", "PS5_DOWN", "PS5_RIGHT");
  assert.equal(storage.spvar.size, 0, "nothing is written before the menu closes");
  tapButtons(first, "PS5_CIRCLE");
  assert.ok(storage.spvar.size > 0);
  assert.deepEqual(readSettings(startZen(script, storage)), [1, 70, 2]);
});

test("saving on change writes at once", () => {
  const storage = createStorage();
  const script = generatePreview(buildFile({ save: { on: "change" } }));
  const zen = startZen(script, storage);
  open(zen);
  tapButtons(zen, "PS5_CROSS");
  assert.ok(storage.spvar.size > 0);
  assert.deepEqual(readSettings(startZen(script, storage)), [1, 60, 1]);
});

test('"load": false starts from the defaults and still saves', () => {
  const storage = createStorage();
  const script = generatePreview(buildFile({ save: { load: false } }));
  const first = startZen(script, storage);
  open(first);
  tapButtons(first, "PS5_CROSS", "PS5_CIRCLE");
  assert.deepEqual(readSettings(startZen(script, storage)), [0, 60, 1]);
});

test("an unchanged menu writes nothing, and a change writes only the word that differs", () => {
  const storage = createStorage();
  const script = generatePreview(buildFile({ save: {} }));
  const zen = startZen(script, storage);
  open(zen);
  tapButtons(zen, "PS5_CIRCLE");
  assert.equal(zen.pvarWrites.length, 0);
  open(zen);
  tapButtons(zen, "PS5_CROSS", "PS5_CIRCLE");
  const writesAfterFirstChange = zen.pvarWrites.length;
  assert.ok(writesAfterFirstChange > 0);
  open(zen);
  tapButtons(zen, "PS5_CROSS", "PS5_CIRCLE");
  assert.ok(
    zen.pvarWrites.length - writesAfterFirstChange <= 1,
    "switching back rewrites only the changed word",
  );
});

test("a setting added at the end keeps the saved values and starts at its default", () => {
  const storage = createStorage();
  const first = startZen(generatePreview(buildFile({ save: {} })), storage);
  open(first);
  tapButtons(first, "PS5_CROSS", "PS5_DOWN", "PS5_RIGHT", "PS5_CIRCLE");
  const script = generatePreview({
    ...buildFile({ save: {} }, [...buildItems(), EXTRA_NUMBER]),
    code: [READ_SETTINGS_CODE, READ_EXTRA_CODE],
  });
  const zen = startZen(script, storage);
  zen.run(10);
  assert.deepEqual(readSettings(zen), [1, 65, 1]);
  zen.press("PS5_SQUARE");
  zen.run(10);
  assert.equal(zen.readOutput("PS5_SHARE"), 7);
});

test("a save from another menu is ignored", () => {
  const storage = createStorage();
  const first = startZen(generatePreview(buildFile({ save: {}, name: "One" })), storage);
  open(first);
  tapButtons(first, "PS5_CROSS", "PS5_CIRCLE");
  assert.deepEqual(
    readSettings(startZen(generatePreview(buildFile({ save: {}, name: "Two" })), storage)),
    [0, 60, 1],
  );
});

const buildProfilesFile = (rows = buildItems()) =>
  buildFile({ save: {}, profiles: PROFILE_SETTINGS }, [{ profile: "Profile" }, ...rows]);

test("each profile keeps its own values, and the one in use is remembered", () => {
  const storage = createStorage();
  const script = generatePreview(buildProfilesFile());
  const zen = startZen(script, storage);
  open(zen);
  tapButtons(zen, "PS5_DOWN", "PS5_CROSS", "PS5_UP", "PS5_RIGHT");
  tapButtons(zen, "PS5_DOWN", "PS5_DOWN", "PS5_RIGHT", "PS5_UP", "PS5_UP");
  tapButtons(zen, "PS5_LEFT");
  tapButtons(zen, "PS5_CIRCLE");
  assert.deepEqual(readSettings(zen), [1, 60, 1], "back on the first profile");
  open(zen);
  tapButtons(zen, "PS5_RIGHT", "PS5_CIRCLE");
  assert.deepEqual(readSettings(zen), [0, 65, 1], "the second profile has its own values");
  const rebooted = startZen(script, storage);
  assert.deepEqual(readSettings(rebooted), [0, 65, 1], "the profile in use comes back");
  open(rebooted);
  tapButtons(rebooted, "PS5_LEFT", "PS5_CIRCLE");
  assert.deepEqual(readSettings(rebooted), [1, 60, 1]);
});

test("a setting added at the end keeps every profile", () => {
  const storage = createStorage();
  const first = startZen(generatePreview(buildProfilesFile()), storage);
  open(first);
  tapButtons(
    first,
    "PS5_DOWN",
    "PS5_CROSS",
    "PS5_UP",
    "PS5_RIGHT",
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_RIGHT",
    "PS5_CIRCLE",
  );
  const script = generatePreview({
    ...buildProfilesFile([...buildItems(), EXTRA_NUMBER]),
    code: [READ_SETTINGS_CODE, READ_EXTRA_CODE],
  });
  const zen = startZen(script, storage);
  assert.deepEqual(readSettings(zen), [0, 65, 1], "the second profile was in use");
  open(zen);
  tapButtons(zen, "PS5_LEFT", "PS5_CIRCLE");
  assert.deepEqual(readSettings(zen), [1, 60, 1], "the first profile kept its values");
  zen.press("PS5_SQUARE");
  zen.run(10);
  assert.equal(zen.readOutput("PS5_SHARE"), 7);
});

test("a reset with a confirm asks first and only the yes resets", () => {
  const storage = createStorage();
  const rows = [
    ...buildItems(),
    { action: "Reset all", do: "reset", confirm: "Reset everything?" },
  ];
  const script = generatePreview(buildFile({ save: {} }, rows));
  const zen = startZen(script, storage);
  open(zen);
  tapButtons(zen, "PS5_CROSS", "PS5_DOWN", "PS5_DOWN", "PS5_DOWN", "PS5_CROSS", "PS5_CIRCLE");
  tapButtons(zen, "PS5_CIRCLE");
  assert.deepEqual(readSettings(zen), [1, 60, 1], "no resets the menu not at all");
  open(zen);
  tapButtons(zen, "PS5_DOWN", "PS5_DOWN", "PS5_DOWN", "PS5_CROSS", "PS5_CROSS", "PS5_CIRCLE");
  assert.deepEqual(readSettings(zen), [0, 60, 1]);
});

const buildCountedFile = (count: number) =>
  buildFile({ save: {}, profiles: { count } }, [{ profile: "Profile" }, ...buildItems()]);

test("the last of sixteen profiles keeps its own values, and comes back after a restart", () => {
  const storage = createStorage();
  const script = generatePreview(buildCountedFile(16));
  const zen = startZen(script, storage);
  open(zen);
  tapButtons(zen, "PS5_LEFT", "PS5_DOWN", "PS5_DOWN", "PS5_RIGHT", "PS5_CIRCLE");
  const rebooted = startZen(script, storage);
  assert.deepEqual(readSettings(rebooted), [0, 65, 1]);
  open(rebooted);
  tapButtons(rebooted, "PS5_RIGHT", "PS5_CIRCLE");
  assert.deepEqual(readSettings(rebooted), [0, 60, 1]);
});

test("a single profile keeps its values when switched", () => {
  const storage = createStorage();
  const script = generatePreview(buildCountedFile(1));
  const zen = startZen(script, storage);
  open(zen);
  tapButtons(zen, "PS5_DOWN", "PS5_DOWN", "PS5_RIGHT", "PS5_UP", "PS5_UP", "PS5_RIGHT");
  tapButtons(zen, "PS5_LEFT", "PS5_CIRCLE");
  assert.deepEqual(readSettings(zen), [0, 65, 1]);
  assert.deepEqual(readSettings(startZen(script, storage)), [0, 65, 1]);
});

test("a profile count outside one to sixteen is refused", () => {
  for (const count of [0, 17])
    assert.throws(() => generatePreview(buildCountedFile(count)), /from 1 to 16/);
});
