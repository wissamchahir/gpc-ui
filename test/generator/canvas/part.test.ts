import assert from "node:assert/strict";
import { test } from "node:test";
import { placePart } from "../../../src/generator/canvas/place.ts";
import { GENERATED_CONSTANTS } from "../../../src/gpc/constants.generated.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import type { Zen } from "../../../src/simulator/index.ts";
import type { PartInput, Part, ValuePart } from "../../../src/generator/canvas/schema.ts";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { TEXT_SIZES } from "../../../src/generator/menu/model.ts";
import { estimateBudget, findOverBudgetReason } from "../../../src/simulator/budget.ts";
import { Oled, OLED_HEIGHT, OLED_WIDTH } from "../../../src/simulator/display/oled.ts";
import { FONTS } from "../../../src/simulator/display/font.ts";
import { requireValue } from "../../require-value.ts";
import { boot } from "../../simulator/boot.ts";
import { buildMenuFile, RAPID_FIRE, SPLASH_TEXT } from "../layouts.ts";
import { ONE_SWITCH } from "../sample-menus.ts";
import { createRandom } from "../random.ts";

const SEED = 118;
const SAMPLES = 100;
const SCRIPT_NAME = "Random canvas";
const PROFILE_NAME = "First";
const SETTING_VALUES: Readonly<Record<string, string>> = {
  rapid_fire: "OFF",
  delay: "-1.25ms",
  mode: "Automatic",
};
const INPUTS = ["L2", "R2", "LX", "LY", "RX", "RY", "SQUARE"] as const;
const STICKS = ["LX", "LY", "RX", "RY"];
const MAXIMUM_LEVEL = 100;
const WAKE_THRESHOLD = 20;
const SPLASH_MILLISECONDS = 100;
const SAVER_SECONDS = 5;
const MILLISECONDS_PER_SECOND = 1000;
const SCREENS = ["splash", "welcome", "status", "screenSaver"] as const;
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

function createPart(random: Random): PartInput {
  const pickColumn = () => random.pickInteger(-OUTSIDE_MARGIN, OLED_WIDTH + OUTSIDE_MARGIN);
  const pickRow = () => random.pickInteger(-OUTSIDE_MARGIN, OLED_HEIGHT + OUTSIDE_MARGIN);
  const x = pickColumn();
  const y = pickRow();
  const input = random.pick(INPUTS);
  const font = random.pick(TEXT_SIZES);
  const invert = random.pick(FLAGS);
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
    (): ValuePart => {
      const common = { kind: "value", x, y, font, invert } as const;
      const source = random.pick(["script", "profile", "setting"] as const);
      return source === "setting"
        ? { ...common, source, setting: random.pick(Object.keys(SETTING_VALUES)) }
        : { ...common, source };
    },
    (): Part => ({ kind: "level", x, y, input, show: "number", font, invert }),
    (): Part => ({
      kind: "level",
      x,
      y,
      input,
      show: "bar",
      width: pickColumn(),
      height: pickRow(),
    }),
  ]);
  return create();
}

function readText(part: ValuePart) {
  switch (part.source) {
    case "script":
      return SCRIPT_NAME;
    case "profile":
      return PROFILE_NAME;
    case "setting":
      return requireValue(SETTING_VALUES[part.setting]);
    default:
      return part satisfies never;
  }
}

function drawPart(display: Oled, given: Part, levels: ReadonlyMap<string, number>) {
  const { part, bounds } = placePart(given);
  const { x, y, width, height } = bounds;
  assert.ok(x >= 0 && width > 0 && x + width <= OLED_WIDTH);
  assert.ok(y >= 0 && height > 0 && y + height <= OLED_HEIGHT);
  switch (part.kind) {
    case "level":
    case "value":
    case "text": {
      if (part.kind === "level" && part.show === "bar") {
        const level = requireValue(levels.get(part.input));
        const minimum = STICKS.includes(part.input) ? -MAXIMUM_LEVEL : 0;
        const filled = Math.floor((width * (level - minimum)) / (MAXIMUM_LEVEL - minimum));
        if (filled) display.drawRectangle(x, y, filled, height, true, LIT);
        break;
      }
      const text =
        part.kind === "text"
          ? part.text
          : part.kind === "value"
            ? readText(part)
            : String(requireValue(levels.get(part.input)));
      const font = TEXT_SIZES.indexOf(part.font);
      const characters = Math.floor(OLED_WIDTH / requireValue(FONTS[font]).width);
      display.drawText(
        x,
        y,
        font,
        [...text.slice(0, characters)].map((character) => character.charCodeAt(0)),
        part.invert ? DARK : LIT,
      );
      break;
    }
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

function checkCanvas(
  zen: Zen,
  parts: readonly Part[],
  levels: ReadonlyMap<string, number>,
  context: string,
) {
  assert.deepEqual(zen.warnings, [], context);
  const expected = new Oled();
  const boxes = parts.map((part) => drawPart(expected, part, levels));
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

function createCanvas(random: Random) {
  return Array.from({ length: random.pickInteger(1, MAXIMUM_PARTS) }, () => createPart(random));
}

function checkSample(random: Random, sample: number) {
  const canvases = {
    splash: { seconds: SPLASH_MILLISECONDS / MILLISECONDS_PER_SECOND, parts: createCanvas(random) },
    welcome: { parts: createCanvas(random) },
    status: { parts: createCanvas(random) },
    screenSaver: { after: SAVER_SECONDS, parts: createCanvas(random) },
  };
  const file = buildMenuFile(
    SCRIPT_NAME,
    [
      RAPID_FIRE,
      {
        number: "Delay",
        id: "delay",
        minimum: -5,
        maximum: 10,
        decimals: 2,
        unit: "ms",
        default: -1.25,
      },
      { choice: "Mode", id: "mode", options: ["Automatic", "Off"] },
      { profile: "Slot" },
    ],
    {
      save: {},
      profiles: { count: 2, names: [PROFILE_NAME, "Second"] },
      ...canvases,
    },
  );
  const { model } = readResolvedMenu(file);
  const script = generatePreview(file);
  const zen = boot(script);
  const context = `Seed ${SEED}, sample ${sample}`;
  assert.equal(findOverBudgetReason(requireValue(estimateBudget(script))), null, context);
  for (const screen of SCREENS) {
    const limit = screen === "screenSaver" ? WAKE_THRESHOLD : MAXIMUM_LEVEL;
    const levels = new Map<string, number>();
    for (const input of INPUTS) {
      const minimum = STICKS.includes(input) ? -limit : 0;
      const level = random.pickInteger(minimum, limit);
      zen.setInput(GENERATED_CONSTANTS[`PS5_${input}`], level);
      levels.set(input, level);
    }
    switch (screen) {
      case "splash":
        zen.step();
        break;
      case "welcome":
        zen.run(SPLASH_MILLISECONDS - zen.now);
        break;
      case "status":
        zen.tap("PS5_CROSS");
        break;
      case "screenSaver":
        zen.run(SAVER_SECONDS * MILLISECONDS_PER_SECOND);
        break;
      default:
        screen satisfies never;
    }
    const canvas = requireValue(model[screen]);
    assert.equal(canvas.parts.length, canvases[screen].parts.length, context);
    checkCanvas(zen, canvas.parts, levels, `${context}, ${screen}`);
  }
}

test("all four canvases fit the Zen and draw exactly the placed parts in order", () => {
  const random = createRandom(SEED);
  for (let sample = 0; sample < SAMPLES; sample++) checkSample(random, sample);
});

test("a bad part and an oversized part leave notes without stopping the build", () => {
  const parts = [
    { kind: "picture", pixels: "logo.png" },
    { kind: "text", x: 999, text: "Hello" },
  ];
  const file = { ...SPLASH_TEXT, splash: { parts } };
  const { model } = readResolvedMenu(file);
  assert.deepEqual(
    model.splash?.notes.map((note) => note.path),
    [
      ["splash", "parts", 0, "pixels"],
      ["splash", "parts", 1, "x"],
    ],
  );
  const zen = boot(generatePreview(file));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["Hello"]);
  assert.equal(zen.display.textCalls[0]?.x, 93);
  assert.deepEqual(zen.warnings, []);
});

test("a later picture covers the dark pixels too and a line can draw over it", () => {
  const parts = [
    { kind: "box", width: 5, height: 2, filled: true },
    { kind: "picture", x: 1, pixels: [".#.", "#.."] },
    { kind: "line", x: 3, toX: 3, toY: 1 },
  ];
  const zen = boot(generatePreview({ ...SPLASH_TEXT, splash: { parts } }));
  zen.step();
  assert.deepEqual(
    zen.display
      .readAscii()
      .split("\n")
      .slice(0, 2)
      .map((row) => row.slice(0, 5)),
    ["#.###", "##.##"],
  );
  assert.deepEqual(zen.warnings, []);
});

test("a text splash leaves out unused picture, circle and line drawing calls", () => {
  assert.doesNotMatch(generatePreview(SPLASH_TEXT), /\b(?:image_oled|circle_oled|line_oled)\(/);
});

test("omitting every canvas costs the same as turning Status off", () => {
  const file = { name: "Probe", menu: ONE_SWITCH.menu };
  assert.equal(generatePreview(file), generatePreview({ ...file, status: false }));
});
