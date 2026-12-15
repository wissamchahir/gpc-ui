import assert from "node:assert/strict";
import { test } from "node:test";
import { inlineDisplayConstants } from "../../../src/generator/library/inline-display-constants.ts";

test("the screen size becomes numbers", () => {
  assert.equal(
    inlineDisplayConstants("rect_oled(0, 0, OLED_WIDTH, OLED_HEIGHT, 0, 1);"),
    "rect_oled(0, 0, 128, 64, 0, 1);",
  );
});

test("the font sizes become numbers", () => {
  assert.equal(
    inlineDisplayConstants("OLED_FONT_SMALL_WIDTH OLED_FONT_MEDIUM_HEIGHT OLED_FONT_LARGE_WIDTH"),
    "7 18 16",
  );
});
