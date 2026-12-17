import assert from "node:assert/strict";
import { test } from "node:test";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import { requireValue } from "../../require-value.ts";
import { buildMenuFile, RAPID_FIRE } from "../layouts.ts";

const PARTS = [{ kind: "text", text: "Ready" }];
const SETTINGS_TO_FILL_STORAGE = 62;

test("bad timing fields leave notes and preserve the parts on every screen", () => {
  const { model } = readResolvedMenu(
    buildMenuFile("Probe", [RAPID_FIRE], {
      splash: { seconds: "two", parts: PARTS },
      welcome: { seconds: 1, wait: "no", once: 2, parts: PARTS },
      status: { sleepAfter: -5, wakeOn: "stick", parts: PARTS },
      screenSaver: { after: 1, parts: PARTS },
    }),
  );
  const splash = requireValue(model.splash);
  const welcome = requireValue(model.welcome);
  const status = requireValue(model.status);
  const screenSaver = requireValue(model.screenSaver);
  const screens = [splash, welcome, status, screenSaver];
  for (const screen of screens) assert.equal(screen.parts.length, 1);
  assert.deepEqual(
    screens.flatMap(({ notes }) => notes.map(({ path }) => path)),
    [
      ["splash", "seconds"],
      ["welcome", "wait"],
      ["welcome", "once"],
      ["status", "sleepAfter"],
      ["status", "wakeOn"],
      ["screenSaver", "after"],
    ],
  );
  assert.equal(welcome.once, false);
  assert.equal(welcome.milliseconds, 1000);
  assert.equal(status.sleepMilliseconds, 0);
  assert.equal(status.wakeOn, "menu");
  assert.equal(screenSaver.afterMilliseconds, 5000);
});

test("Welcome leaves the last storage word to the saved settings when they need it", () => {
  const items = Array.from({ length: SETTINGS_TO_FILL_STORAGE }, (_, index) => ({
    number: "Time",
    id: `time_${index}`,
    minimum: -32768,
    maximum: 32767,
    default: 0,
  }));
  const { model } = readResolvedMenu(
    buildMenuFile("Probe", items, {
      save: {},
      welcome: { once: true, parts: PARTS },
    }),
  );
  const welcome = requireValue(model.welcome);
  assert.equal(welcome.once, false);
  assert.deepEqual(
    welcome.notes.map(({ path }) => path),
    [["welcome", "once"]],
  );
});
