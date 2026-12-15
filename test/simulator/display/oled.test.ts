import assert from "node:assert/strict";
import { test } from "node:test";
import { boot } from "../boot.ts";
import { wrapInMain } from "../boot.ts";
import type { Zen } from "../../../src/simulator/index.ts";
import { requireValue } from "../../require-value.ts";

const FIRST_VISIBLE_GLYPH_CODE = 33;
const LAST_GLYPH_CODE = 136;

const sumLitPixels = (zen: Zen): number => zen.oled.reduce((total, pixel) => total + pixel, 0);
const readPixel = (zen: Zen, column: number, row: number): number =>
  requireValue(zen.oled[row * 128 + column]);

function draw(body: string, declarations = ""): Zen {
  const zen = boot(wrapInMain(body, declarations));
  zen.step();
  return zen;
}

test("the display is 128x64 and starts dark", () => {
  const zen = boot("main { }");
  assert.equal(zen.oled.length, 128 * 64);
  assert.equal(sumLitPixels(zen), 0);
  assert.equal(zen.readScreenAscii().split("\n").length, 64);
});

test("cls_oled fills the screen with one color", () => {
  assert.equal(sumLitPixels(draw("cls_oled(OLED_WHITE);")), 128 * 64);
  assert.equal(sumLitPixels(draw("cls_oled(OLED_WHITE); cls_oled(OLED_BLACK);")), 0);
});

test("pixel_oled sets and clears one pixel", () => {
  const zen = draw(
    "pixel_oled(5, 6, OLED_WHITE); pixel_oled(7, 8, OLED_WHITE); pixel_oled(7, 8, OLED_BLACK);",
  );
  assert.equal(readPixel(zen, 5, 6), 1);
  assert.equal(sumLitPixels(zen), 1);
});

test("rect_oled draws outlines and filled rectangles", () => {
  const outline = draw("rect_oled(10, 10, 5, 4, FALSE, OLED_WHITE);");
  assert.equal(sumLitPixels(outline), 5 * 4 - 3 * 2);
  assert.equal(readPixel(outline, 12, 11), 0);
  assert.equal(readPixel(outline, 14, 13), 1);
  assert.equal(sumLitPixels(draw("rect_oled(0, 0, 128, 64, TRUE, OLED_WHITE);")), 128 * 64);
  const filled = draw("rect_oled(10, 10, 5, 4, TRUE, OLED_WHITE);");
  assert.equal(sumLitPixels(filled), 20);
});

test("line_oled draws a diagonal and a thick line", () => {
  const diagonal = draw("line_oled(0, 0, 9, 9, 1, OLED_WHITE);");
  assert.equal(sumLitPixels(diagonal), 10);
  assert.equal(readPixel(diagonal, 4, 4), 1);
  const horizontal = draw("line_oled(0, 5, 9, 5, 3, OLED_WHITE);");
  assert.ok(sumLitPixels(horizontal) >= 30);
  assert.equal(readPixel(horizontal, 5, 4), 1);
  assert.equal(readPixel(horizontal, 5, 6), 1);
  assert.equal(readPixel(horizontal, 5, 7), 0);
});

test("circle_oled draws outlines and discs", () => {
  const disc = draw("circle_oled(32, 32, 10, TRUE, OLED_WHITE);");
  assert.equal(readPixel(disc, 32, 32), 1);
  assert.equal(readPixel(disc, 32, 22), 1);
  assert.equal(readPixel(disc, 32, 20), 0);
  const ring = draw("circle_oled(32, 32, 10, FALSE, OLED_WHITE);");
  assert.equal(readPixel(ring, 32, 32), 0);
  assert.equal(readPixel(ring, 42, 32), 1);
  assert.ok(sumLitPixels(ring) < sumLitPixels(disc));
});

test("putc_oled with puts_oled draws buffered characters in each font size", () => {
  const small = draw(
    "putc_oled(1, ASCII_UPPER_H); putc_oled(2, ASCII_UPPER_I); puts_oled(0, 0, OLED_FONT_SMALL, 2, OLED_WHITE);",
  );
  assert.deepEqual(small.readScreenText(), ["HI"]);
  const listLitColumns = (zen: Zen): number[] =>
    [...zen.oled.keys()].filter((index) => zen.oled[index]).map((index) => index % 128);
  assert.ok(Math.max(...listLitColumns(small)) < 14);
  const medium = draw(
    "putc_oled(1, ASCII_UPPER_H); putc_oled(2, ASCII_UPPER_I); puts_oled(0, 0, OLED_FONT_MEDIUM, 2, OLED_WHITE);",
  );
  const mediumRightmostColumn = Math.max(...listLitColumns(medium));
  assert.ok(mediumRightmostColumn >= 11);
  assert.ok(mediumRightmostColumn < 22);
  const large = draw(
    "putc_oled(1, ASCII_UPPER_H); putc_oled(2, ASCII_UPPER_I); puts_oled(0, 0, OLED_FONT_LARGE, 2, OLED_WHITE);",
  );
  const largeRightmostColumn = Math.max(...listLitColumns(large));
  assert.ok(largeRightmostColumn >= 16);
  assert.ok(largeRightmostColumn < 32);
  const findLitHeight = (zen: Zen): number =>
    Math.max(
      ...[...zen.oled.keys()]
        .filter((index) => zen.oled[index])
        .map((index) => Math.floor(index / 128)),
    );
  assert.ok(findLitHeight(small) < 10);
  const mediumHeight = findLitHeight(medium);
  assert.ok(mediumHeight < 18);
  assert.ok(mediumHeight >= 10);
  const largeHeight = findLitHeight(large);
  assert.ok(largeHeight < 26);
  assert.ok(largeHeight >= 18);
});

test("glyphs for ASCII 32..126 and 127..136 all draw something except the space", () => {
  for (let code = FIRST_VISIBLE_GLYPH_CODE; code <= LAST_GLYPH_CODE; code++) {
    const zen = draw(`putc_oled(1, ${code}); puts_oled(0, 0, OLED_FONT_SMALL, 1, OLED_WHITE);`);
    assert.ok(sumLitPixels(zen) > 0, `glyph ${code} is blank`);
  }
  assert.equal(
    sumLitPixels(draw("putc_oled(1, 32); puts_oled(0, 0, OLED_FONT_SMALL, 1, OLED_WHITE);")),
    0,
  );
});

test("text drawn in OLED_BLACK on a white bar draws dark pixels", () => {
  const zen = draw(
    "rect_oled(0, 0, 128, 11, TRUE, OLED_WHITE); print(2, 1, OLED_FONT_SMALL, OLED_BLACK, addr(T));",
    'const string T = "MENU";',
  );
  const dark = [...zen.oled.keys()].filter((index) => index < 128 * 11 && !zen.oled[index]).length;
  assert.ok(dark > 20);
  assert.deepEqual(zen.readScreenText(), ["MENU"]);
});

test("image_oled unpacks bits MSB first as a continuous stream", () => {
  const zen = draw(
    "image_oled(10, 20, OLED_WHITE, TRUE, addr(I));",
    "const image I = { 3, 3, 0b10101010, 0b10000000 };",
  );
  const readRowText = (row: number): string =>
    [10, 11, 12].map((column) => readPixel(zen, column, row)).join("");
  assert.equal(readRowText(20), "101");
  assert.equal(readRowText(21), "010");
  assert.equal(readRowText(22), "101");
});

test("image_oled without clear_background leaves the pixels under zero bits alone", () => {
  const zen = draw(
    "cls_oled(OLED_WHITE); image_oled(0, 0, OLED_WHITE, FALSE, addr(I)); image_oled(8, 0, OLED_WHITE, TRUE, addr(I));",
    "const image I = { 8, 1, 0b01010101 };",
  );
  assert.equal(readPixel(zen, 0, 0), 1);
  assert.equal(readPixel(zen, 8, 0), 0);
  assert.equal(readPixel(zen, 9, 0), 1);
});

test("readScreenText lists one string per text call, top to bottom then left to right, and resets on cls_oled", () => {
  const source = `
    const string A = "bottom"; const string B = "left"; const string C = "right";
    int phase;
    main {
      if (phase == 0) {
        print(60, 30, OLED_FONT_SMALL, OLED_WHITE, addr(A));
        print(70, 5, OLED_FONT_SMALL, OLED_WHITE, addr(C));
        print(2, 5, OLED_FONT_SMALL, OLED_WHITE, addr(B));
      } else { cls_oled(OLED_BLACK); }
      phase++;
    }
  `;
  const zen = boot(source);
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["left", "right", "bottom"]);
  zen.step();
  assert.deepEqual(zen.readScreenText(), []);
});

test("glyph codes show up in readScreenText as symbols", () => {
  const zen = draw(
    "putc_oled(1, ASCII_PS_CROSS); putc_oled(2, ASCII_UPPER_A); puts_oled(0, 0, OLED_FONT_SMALL, 2, OLED_WHITE);",
  );
  const text = requireValue(zen.readScreenText()[0]);
  assert.equal(text.length, 2);
  assert.equal(text[1], "A");
});

test("drawing off the screen is clipped, and text at x outside 0..127 warns", () => {
  const zen = draw(
    "putc_oled(1, ASCII_UPPER_A); puts_oled(far, 0, OLED_FONT_SMALL, 1, OLED_WHITE); puts_oled(125, 0, OLED_FONT_SMALL, 1, OLED_WHITE);",
    "int far = 300;",
  );
  assert.ok(
    zen.warnings.some((warning) => /Argument 1 of 'puts_oled' is 300/.test(warning.message)),
  );
  assert.ok(sumLitPixels(zen) > 0);
});
