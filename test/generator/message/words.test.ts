import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import type { Look } from "../../../src/generator/options/catalog.ts";
import { tapButtons } from "../zen-input.ts";
import { requireValue } from "../../require-value.ts";
import { checkFrames, CIRCLE, countLit, CROSS, readPixel, startZen } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;

type MessageLook = Look[string];

function buildResetFile(message: MessageLook): MenuFile {
  return buildMenuFile(
    "Toast",
    [
      { action: "Reset", do: "reset" },
      { switch: "Rapid fire", id: "rapid" },
    ],
    { listEnds: "stop", drawing: { message } },
  );
}

function drawToast(message: MessageLook) {
  const zen = startZen(buildResetFile(message));
  tapButtons(zen, CROSS);
  return zen.oled;
}

function measureBox(pixels: Uint8Array, top: number, bottom: number) {
  const columns = Array.from({ length: SCREEN_WIDTH }, (_, x) => x).filter(
    (x) => countLit(pixels, { left: x, top, right: x + 1, bottom }) > 0,
  );
  return { left: requireValue(columns[0]), right: requireValue(columns.at(-1)) };
}

test("a toast is as wide as its text and sits where its anchor puts it", () => {
  const left = measureBox(drawToast({ anchor: "topLeft" }), 0, 10);
  const right = measureBox(drawToast({ anchor: "topRight" }), 0, 10);
  assert.ok(left.right - left.left < 126);
  assert.ok(right.left > left.left);
});

test("text longer than a narrow width is cut and the menu still builds", () => {
  const withToast = drawToast({ anchor: "topLeft", width: 40 });
  const zen = startZen(buildResetFile({ anchor: "topLeft", width: 40 }));
  const withoutToast = zen.oled;
  for (let y = 0; y < 8; y++)
    for (let x = 48; x < SCREEN_WIDTH; x++)
      assert.equal(readPixel(withToast, x, y), readPixel(withoutToast, x, y), `${x},${y}`);
});

test("an option longer than a set width is cut at the value toast's edge", () => {
  const file = buildMenuFile(
    "Value",
    [
      {
        choice: "Fire",
        id: "fire",
        options: ["Single", "Burst fire", "Automatic"],
        default: "Burst fire",
      },
    ],
    {
      listEnds: "stop",
      code: "main { if (event_press(PS5_L3)) show_value(0); }",
      drawing: { message: { width: 40, style: "border", anchor: "center" } },
    },
  );
  const zen = startZen(file);
  zen.tap(CIRCLE);
  zen.run(40);
  zen.tap("PS5_L3");
  zen.run(100);
  const { left, right } = measureBox(zen.oled, 0, SCREEN_HEIGHT);
  assert.equal(right - left + 1, 40);
  checkFrames(file, ["PS5_CIRCLE", 40, "PS5_L3", 100]);
});
