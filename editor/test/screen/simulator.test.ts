import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "gpc-ui/generator/generate/preview.ts";
import { SCREEN_KINDS } from "../../src/catalog/kinds.ts";
import { findFocus } from "../../src/screen/navigation.ts";
import { createCompileCache, startZen } from "../../src/screen/simulator.ts";

const createParts = (x: number) => [{ kind: "box", x, width: 1, height: 1, filled: true }];
const MENU = { name: "Canvas", menu: { title: "Menu", items: [] } };
const SCREENS = {
  splash: { parts: createParts(0), seconds: 10 },
  welcome: { parts: createParts(1), seconds: 0.001, once: true },
  status: { parts: createParts(2), sleepAfter: 0.001 },
  screenSaver: { parts: createParts(3), after: 5 },
};

test("selection freezes each screen before competing timers run", () => {
  const compile = createCompileCache();
  for (const [index, { key }] of SCREEN_KINDS.entries()) {
    for (const file of [
      { ...MENU, ...SCREENS },
      { ...MENU, [key]: SCREENS[key] },
    ]) {
      const program = compile(generatePreview(file));
      assert.ok(program);
      for (const path of [[key], [key, "parts", 0]]) {
        const zen = startZen(program, file, findFocus(path), []);
        assert.equal(zen.oled.indexOf(1), index, key);
        assert.deepEqual(zen.warnings, []);
      }
    }
  }
});

test("a one-hour screen saver opens in a single frame", () => {
  const file = { ...MENU, screenSaver: { after: 3600, parts: createParts(3) } };
  const program = createCompileCache()(generatePreview(file));
  assert.ok(program);
  const zen = startZen(program, file, "screenSaver", []);
  assert.equal(zen.oled.indexOf(1), 3);
  assert.ok(zen.now < 100);
});

test("selecting a canvas leaves startup timing unchanged in Play", () => {
  const file = { ...MENU, ...SCREENS };
  const program = createCompileCache()(generatePreview(file));
  assert.ok(program);
  startZen(program, file, "status", []);
  const zen = startZen(program, file, "boot", []);
  assert.equal(zen.oled.indexOf(1), 0);
  zen.run(5000);
  assert.equal(zen.oled.indexOf(1), 3);
});

test("playing from a selected welcome screen keeps its duration", () => {
  const file = {
    ...MENU,
    welcome: { parts: createParts(0), seconds: 0.1 },
    status: { parts: createParts(1) },
  };
  const program = createCompileCache()(generatePreview(file));
  assert.ok(program);
  const zen = startZen(program, file, "welcome", []);
  zen.run(50);
  assert.equal(zen.oled.indexOf(1), 0);
  zen.run(50);
  zen.step();
  assert.equal(zen.oled.indexOf(1), 1);
});

test("playing from a selected status screen keeps its sleep timer", () => {
  const file = { ...MENU, status: { parts: createParts(2), sleepAfter: 0.1 } };
  const program = createCompileCache()(generatePreview(file));
  assert.ok(program);
  const zen = startZen(program, file, "status", []);
  zen.run(50);
  assert.equal(zen.oled.indexOf(1), 2);
  zen.run(50);
  assert.ok(zen.oled.every((pixel) => pixel === 0));
});
