import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import type { MenuFile, DrawingItem } from "../../../../src/generator/generate/menu-file.ts";
import type { Zen } from "../../../../src/simulator/index.ts";
import { tapButtons } from "../../zen-input.ts";
import { requireValue } from "../../../require-value.ts";
import { checkFrames, countLit, CROSS, DOWN, readPixel, RIGHT, startZen } from "../../frames.ts";
import type { Step } from "../../frames.ts";
import { buildMenuFile } from "../../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const LEFT_LABEL_AREA = { left: 0, top: 24, right: 31, bottom: 36 };

const buildMenu = (
  items: DrawingItem[],
  drawing: MenuFile["drawing"] = {},
  extra: Record<string, unknown> = {},
): MenuFile => buildMenuFile("Probe", items, { listEnds: "stop", drawing, ...extra });

const buildSwitches = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ switch: `Row ${index}`, id: `row${index}` }));

const readSettings = (zen: Zen) => {
  const settings = zen.readVariable("setting");
  assert.ok(Array.isArray(settings), "The setting variable is not an array");
  return settings;
};
const readSetting = (zen: Zen, index: number) => requireValue(readSettings(zen)[index]);

test("rows reach the right edge when the list does not scroll", () => {
  const zen = startZen(buildMenu(buildSwitches(3)));
  assert.equal(readPixel(zen.oled, 126, 14), 1);
  const scrolling = startZen(buildMenu(buildSwitches(12)));
  assert.equal(readPixel(scrolling.oled, 122, 14), 0);
});

test("holding right fills a 0 to 100 slider and number in about two seconds", () => {
  const zen = startZen(
    buildMenu(
      [
        { number: "Volume", id: "volume", minimum: 0, maximum: 100, bar: true },
        { number: "Plain", id: "plain", minimum: 0, maximum: 100 },
      ],
      { controls: { repeat: true } },
    ),
  );
  tapButtons(zen, RIGHT);
  assert.ok(readSetting(zen, 0) >= 2, "one press moves the slider fill by at least one pixel");
  for (const index of [0, 1]) {
    if (index) tapButtons(zen, DOWN);
    zen.press(RIGHT);
    zen.run(500);
    assert.ok(readSetting(zen, index) > 1 && readSetting(zen, index) < 100);
    zen.run(1700);
    zen.release(RIGHT);
    zen.run(20);
    assert.equal(readSettings(zen)[index], 100);
  }
});

test("a quick press after a long rest moves one step, and taps reach the end", () => {
  const zen = startZen(
    buildMenu([
      { number: "Plain", id: "plain", minimum: 0, maximum: 30 },
      { switch: "Other", id: "other" },
    ]),
  );
  zen.run(3000);
  tapButtons(zen, CROSS);
  assert.equal(readSettings(zen)[0], 1);
  tapButtons(zen, ...Array<string>(40).fill(RIGHT));
  assert.equal(readSettings(zen)[0], 30);
});

test("Cross cycles a choice and steps a number or slider, wrapping at the top", () => {
  const zen = startZen(
    buildMenu([
      { choice: "Mode", id: "mode", options: ["A", "B", "C"] },
      { number: "Rate", id: "rate", minimum: 0, maximum: 2 },
      { number: "Volume", id: "volume", minimum: 0, maximum: 10, step: 5, bar: true },
    ]),
  );
  const seen: number[][] = [];
  for (const row of [0, 1, 2]) {
    const values: number[] = [];
    for (let press = 0; press < 3; press++) {
      tapButtons(zen, CROSS);
      values.push(readSetting(zen, row));
    }
    seen.push(values);
    tapButtons(zen, DOWN);
  }
  assert.deepEqual(seen, [
    [1, 2, 0],
    [1, 2, 0],
    [5, 10, 0],
  ]);
});

test("scroll dots stay at five and the count stays on one line inside the screen", () => {
  const dots = startZen(buildMenu(buildSwitches(20), { scrollbar: { style: "dots" } }));
  tapButtons(dots, ...Array<string>(10).fill(DOWN));
  const litRows = new Set<number>();
  for (let y = 12; y < SCREEN_HEIGHT; y++)
    if (readPixel(dots.oled, 125, y) || readPixel(dots.oled, 126, y)) litRows.add(y);
  const groupCount = [...litRows].filter((y) => !litRows.has(y - 1)).length;
  assert.equal(groupCount, 5);
  const scrollCases: readonly (readonly [number, number])[] = [
    [9, 3],
    [120, 105],
  ];
  for (const [count, presses] of scrollCases) {
    const zen = startZen(buildMenu(buildSwitches(count), { scrollbar: { style: "count" } }));
    tapButtons(zen, ...Array<string>(presses).fill(DOWN));
    const text = zen.readScreenText().join("");
    assert.ok(text.includes(`${presses + 1}/${count}`), text);
  }
});

test("segments stay inside their row", () => {
  const items = [
    { switch: "Above", id: "above" },
    { choice: "Mode", id: "mode", options: ["A", "B", "C"], look: "segments" },
    { switch: "Below", id: "below" },
  ];
  const zen = startZen(buildMenu(items));
  const readLabelY = (text: string) => {
    const call = zen.display.textCalls.find((candidate) => candidate.text === text);
    assert.ok(call);
    return call.y;
  };
  const pitch = readLabelY("Below") - readLabelY("Mode");
  const top = readLabelY("Mode") - 2;
  assert.equal(countLit(zen.oled, { left: 90, top, right: SCREEN_WIDTH, bottom: top + 1 }), 0);
  assert.equal(
    countLit(zen.oled, {
      left: 90,
      top: top + pitch - 1,
      right: SCREEN_WIDTH,
      bottom: top + pitch,
    }),
    0,
  );
  assert.ok(
    countLit(zen.oled, { left: 90, top: top + 1, right: SCREEN_WIDTH, bottom: top + pitch - 1 }) >
      0,
  );
  checkFrames(buildMenu(items), ["PS5_DOWN", "PS5_CROSS", "PS5_RIGHT", "PS5_DOWN"]);
});

const buildWaiting = (hidden: string) =>
  buildMenu(
    [
      { switch: "Turbo", id: "turbo" },
      { number: "Rate", id: "rate", minimum: 0, maximum: 20, when: "turbo" },
      { switch: "Other", id: "other" },
    ],
    {},
    { hidden },
  );

test("dimmed draws a waiting row in a checkerboard and strike draws a line", () => {
  const dimmed = startZen(buildWaiting("dimmed"));
  for (let y = 24; y < 36; y++)
    for (let x = 0; x < SCREEN_WIDTH - 1; x++)
      assert.ok(
        !(
          readPixel(dimmed.oled, x, y) &&
          readPixel(dimmed.oled, x + 1, y) &&
          readPixel(dimmed.oled, x, y + 1)
        ),
      );
  assert.ok(countLit(dimmed.oled, { left: 0, top: 24, right: 61, bottom: 36 }) > 10);
  const struck = startZen(buildWaiting("strike"));
  assert.ok(countLit(struck.oled, { left: 4, top: 30, right: 27, bottom: 31 }) >= 20);
  for (const hidden of ["dimmed", "strike"])
    checkFrames(buildWaiting(hidden), ["PS5_DOWN", "PS5_CROSS", "PS5_UP", "PS5_CROSS", "PS5_DOWN"]);
});

test("a marker highlight is refused", () => {
  assert.throws(() =>
    generatePreview(buildMenu(buildSwitches(2), { highlight: { marker: "arrow" } })),
  );
});

test("label, value and question alignment work without a width", () => {
  const items = [
    { switch: "Turbo", id: "turbo" },
    { action: "Quit menu", do: "close", confirm: "Close?" },
  ];
  const left = startZen(buildMenu(items));
  const centered = startZen(
    buildMenu(items, {
      label: { align: "center" },
      value: { align: "center" },
      question: { align: "right" },
    }),
  );
  assert.ok(countLit(left.oled, LEFT_LABEL_AREA) > 0);
  assert.equal(countLit(centered.oled, LEFT_LABEL_AREA), 0);
  assert.ok(countLit(centered.oled, { left: 40, top: 24, right: 91, bottom: 36 }) > 0);
  const steps: readonly Step[] = ["PS5_DOWN", "PS5_CROSS", "PS5_RIGHT", "PS5_CIRCLE"];
  checkFrames(
    buildMenu(items, {
      label: { align: "right" },
      value: { align: "center" },
      question: { align: "right" },
    }),
    steps,
  );
});
