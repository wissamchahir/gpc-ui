import assert from "node:assert/strict";
import { test } from "node:test";
import { placePart } from "../../../src/generator/canvas/place.ts";
import type { Part } from "../../../src/generator/canvas/schema.ts";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { TEXT_SIZES } from "../../../src/generator/menu/model.ts";
import { estimateBudget, findOverBudgetReason } from "../../../src/simulator/budget.ts";
import { Oled, OLED_HEIGHT, OLED_WIDTH } from "../../../src/simulator/display/oled.ts";
import { requireValue } from "../../require-value.ts";
import { runCycles } from "../../simulator/boot.ts";
import { buildMenuFile, RAPID_FIRE } from "../layouts.ts";
import { createRandom } from "../random.ts";

const SEED = 118;
const CANVASES = 100;
const MAXIMUM_PARTS = 16;
const MAXIMUM_TEXT_LENGTH = 30;
const CHARACTERS = [..."A BCDEFGHijklmnop0123456789!?.%#$-+_/"];
const FLAGS = [true, false] as const;
const PIXELS = ["#", "."] as const;
const OUTSIDE_MARGIN = 20;
const LIT = 1;
const DARK = 0;
const LINE_THICKNESS = 1;

type Random = ReturnType<typeof createRandom>;

function createPicture(random: Random) {
  const width = random.pickInteger(1, OLED_WIDTH + OUTSIDE_MARGIN);
  const height = random.pickInteger(1, OLED_HEIGHT + OUTSIDE_MARGIN);
  return Array.from({ length: height }, () =>
    Array.from({ length: width }, () => random.pick(PIXELS)).join(""),
  );
}

function createPart(random: Random): Part {
  const pickColumn = () => random.pickInteger(-OUTSIDE_MARGIN, OLED_WIDTH + OUTSIDE_MARGIN);
  const pickRow = () => random.pickInteger(-OUTSIDE_MARGIN, OLED_HEIGHT + OUTSIDE_MARGIN);
  const x = pickColumn();
  const y = pickRow();
  const create = random.pick([
    (): Part => ({
      kind: "text",
      x,
      y,
      text: Array.from({ length: random.pickInteger(1, MAXIMUM_TEXT_LENGTH) }, () =>
        random.pick(CHARACTERS),
      ).join(""),
      font: random.pick(TEXT_SIZES),
      invert: random.pick(FLAGS),
    }),
    (): Part => ({ kind: "picture", x, y, pixels: createPicture(random) }),
    (): Part => ({
      kind: "box",
      x,
      y,
      width: pickColumn(),
      height: pickRow(),
      filled: random.pick(FLAGS),
    }),
    (): Part => ({ kind: "line", x, y, toX: pickColumn(), toY: pickRow() }),
    (): Part => ({ kind: "circle", x, y, radius: pickRow(), filled: random.pick(FLAGS) }),
  ]);
  return create();
}

function drawPart(display: Oled, given: Part) {
  const { part, bounds } = placePart(given);
  const { x, y, width, height } = bounds;
  assert.ok(x >= 0 && width > 0 && x + width <= OLED_WIDTH);
  assert.ok(y >= 0 && height > 0 && y + height <= OLED_HEIGHT);
  switch (part.kind) {
    case "text":
      display.drawText(
        x,
        y,
        TEXT_SIZES.indexOf(part.font),
        [...part.text].map((character) => character.charCodeAt(0)),
        part.invert ? DARK : LIT,
      );
      break;
    case "picture":
      for (let row = 0; row < height; row++)
        for (let column = 0; column < width; column++)
          display.drawPixel(x + column, y + row, part.pixels[row]?.[column] === "#" ? LIT : DARK);
      break;
    case "box":
      display.drawRectangle(x, y, width, height, part.filled, LIT);
      break;
    case "line":
      display.drawLine(part.x, part.y, part.toX, part.toY, LINE_THICKNESS, LIT);
      break;
    case "circle":
      display.drawCircle(x + part.radius, y + part.radius, part.radius, part.filled, LIT);
      break;
    default:
      return part satisfies never;
  }
  return bounds;
}

function checkCanvas(parts: Part[], sample: number) {
  const file = buildMenuFile("Canvas", [RAPID_FIRE], { splash: { parts } });
  const script = generatePreview(file);
  const zen = runCycles(script);
  const context = `Seed ${SEED}, canvas ${sample}`;
  assert.deepEqual(zen.warnings, [], context);
  assert.equal(findOverBudgetReason(requireValue(estimateBudget(script))), null, context);
  const expected = new Oled();
  const boxes = parts.map((part) => drawPart(expected, part));
  for (const [index, pixel] of zen.oled.entries()) {
    const column = index % OLED_WIDTH;
    const row = Math.floor(index / OLED_WIDTH);
    assert.equal(pixel, expected.pixels[index], `${context}, pixel ${column},${row}`);
    if (pixel === LIT)
      assert.ok(
        boxes.some(
          ({ x, y, width, height }) =>
            column >= x && column < x + width && row >= y && row < y + height,
        ),
        `${context}, pixel ${column},${row} is outside every part`,
      );
  }
}

test("random splashes fit the Zen and draw exactly the placed parts in order", () => {
  const random = createRandom(SEED);
  for (let sample = 0; sample < CANVASES; sample++) {
    const length = random.pickInteger(1, MAXIMUM_PARTS);
    checkCanvas(
      Array.from({ length }, () => createPart(random)),
      sample,
    );
  }
});
