import assert from "node:assert/strict";
import { test } from "node:test";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { checkFrames, countLit, playFromCurrentScreen, readFrame } from "../frames.ts";
import type { Step } from "../frames.ts";
import { RAPID_FIRE, RESTYLED_INPUT, STATUS_INPUT } from "../layouts.ts";

const SCREEN_WIDTH = 128;

const MOVES: readonly Step[] = [
  { set: "PS5_LX", value: 60 },
  { set: "PS5_LY", value: -40 },
  { set: "PS5_RX", value: -100 },
  { set: "PS5_RY", value: 100 },
  { set: "PS5_L2", value: 30 },
  { set: "PS5_R2", value: 85 },
  { press: "PS5_SQUARE" },
  20,
  { set: "PS5_LX", value: -7 },
  { release: "PS5_SQUARE" },
  20,
  { set: "PS5_R2", value: 100 },
  { press: "PS5_TRIANGLE" },
  20,
  { release: "PS5_TRIANGLE" },
  { set: "PS5_L2", value: 0 },
  { set: "PS5_R2", value: 0 },
  { set: "PS5_LX", value: 0 },
  { set: "PS5_LY", value: 0 },
  { set: "PS5_RX", value: 0 },
  { set: "PS5_RY", value: 0 },
  20,
];
const CLOSED_MENU_MOVES: readonly Step[] = [
  "PS5_CROSS",
  "PS5_CIRCLE",
  ...MOVES,
  { press: "PS5_L2" },
  "PS5_OPTIONS",
  { release: "PS5_L2" },
  "PS5_CROSS",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for a restyled input display", () => {
  checkFrames(RESTYLED_INPUT, CLOSED_MENU_MOVES);
});

test("the stripped script draws the same frames for the closed menu input display", () => {
  checkFrames(STATUS_INPUT, CLOSED_MENU_MOVES);
});

const buildTriggersMenu = (style: string): MenuFile => ({
  name: "Probe",
  status: { show: [] },
  save: false,
  menu: { title: "TRIGGERS", items: [RAPID_FIRE] },
  drawing: { triggers: { style } },
});

const findLitColumns = (frame: Uint8Array, top: number, bottom: number) =>
  Array.from({ length: SCREEN_WIDTH }, (_, x) => x).filter(
    (x) => countLit(frame, { left: x, top, right: x + 1, bottom }) > 0,
  );

test("trigger labels keep one x in every style and clear the stick boxes", () => {
  const places = ["bar", "number", "both"].map((style) => {
    const zen = boot(generateUnoptimized(buildTriggersMenu(style)));
    playFromCurrentScreen(zen, [200]);
    const label = zen.display.textCalls.find((call) => call.text === "L2");
    assert.ok(label);
    const boxColumns = findLitColumns(zen.oled, label.y, label.y + 1);
    return { style, x: label.x, sticksRight: Math.max(...boxColumns.filter((x) => x < label.x)) };
  });
  const [first] = places;
  assert.ok(first);
  for (const place of places) {
    assert.equal(place.x, first.x, `${place.style} label x`);
    assert.ok(place.x - place.sticksRight >= 4, `${place.style} label touches the stick box`);
  }
});

test("an empty trigger bar shows its track to the full width", () => {
  const zen = boot(generateUnoptimized(buildTriggersMenu("bar")));
  const frame = readFrame(playFromCurrentScreen(zen, [200]), -1);
  const rows = Array.from({ length: 48 }, (_, y) => findLitColumns(frame, y + 16, y + 17));
  const tracks = rows.filter((columns) => columns.filter((x) => x >= 80).length >= 30);
  assert.ok(tracks.length >= 4, `${tracks.length} track lines`);
  for (const columns of tracks)
    assert.ok(Math.max(...columns) <= 123, "the track reaches the edge");
});

test("the closed menu input display keeps the stick boxes off the left edge", () => {
  const zen = boot(generateUnoptimized(buildTriggersMenu("bar")));
  const frame = readFrame(playFromCurrentScreen(zen, [200]), -1);
  const columns = findLitColumns(frame, 20, 64);
  assert.equal(Math.min(...columns), SCREEN_WIDTH - 1 - Math.max(...columns));
});
