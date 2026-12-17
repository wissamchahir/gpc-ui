import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import {
  generateMeasuredPreview,
  generatePreview,
} from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import {
  OPTIONS,
  buildTableName,
  type Look,
  type OptionDefinition,
  type Value,
} from "../../../src/generator/options/catalog.ts";
import { boot } from "../../simulator/boot.ts";
import { play, areFramesSame } from "../zen-input.ts";
import { MenuError } from "../../../src/generator/menu/error.ts";
import { estimateBudget, ZEN_LIMITS } from "../../../src/simulator/budget.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../../src/simulator/display/oled.ts";
import { ONE_SWITCH, TWO_SUBMENUS } from "../sample-menus.ts";
import { createRandom } from "../random.ts";

const RANDOM_OPTION_COUNT = 5;
const BOOLEAN_TRUE_CHANCE = 0.5;
const MINIMUM_SAMPLE = -6;
const MAXIMUM_SAMPLE = 6;
const SIZE_SAMPLES = [0, 0, 20, 40, 60] as const;
const TIMEOUT_MILLISECONDS = 90000;
const SEEDS = [31, 62, 93, 124] as const;
const BUTTONS = ["PS5_DOWN", "PS5_CROSS", "PS5_RIGHT", "PS5_CIRCLE"] as const;

test("every option with a table is read by the library", () => {
  const folder = new URL("../../../src/generator/", import.meta.url);
  const library = readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".gpc"))
    .map((name) => readFileSync(new URL(name, folder), "utf8"))
    .join("\n");
  const missing = OPTIONS.filter(
    (definition) => definition.isTable && !library.includes(buildTableName(definition)),
  );
  assert.deepEqual(missing.map(buildTableName), []);
});

test("a look with a wrong value is refused with a message", () => {
  const file: MenuFile = { ...TWO_SUBMENUS, drawing: { title: { position: "sideways" } } };
  assert.throws(() => generatePreview(file), /position/);
});

const drawSample = (
  definition: OptionDefinition,
  source: ReturnType<typeof createRandom>,
): Value => {
  if (definition.type === "bool") return source.next() < BOOLEAN_TRUE_CHANCE;
  if (definition.type === "enum") return source.pick([...definition.values]);
  if (definition.property === "width" || definition.property === "height")
    return source.pick(SIZE_SAMPLES);
  const low = Math.max(definition.minimum, MINIMUM_SAMPLE);
  return source.pickInteger(low, Math.max(low, Math.min(definition.maximum, MAXIMUM_SAMPLE)));
};

test("random looks draw the same frames after stripping", { timeout: TIMEOUT_MILLISECONDS }, () => {
  const choices = OPTIONS.filter(
    (option) => option.levels.includes("menu") && option.part !== "controls",
  );
  for (const seed of SEEDS) {
    const source = createRandom(seed);
    const drawing: Look = {};
    for (let index = 0; index < RANDOM_OPTION_COUNT; index++) {
      const definition = source.pick(choices);
      (drawing[definition.part] ??= {})[definition.property] = drawSample(definition, source);
    }
    const file = { ...TWO_SUBMENUS, drawing };
    const rawFrames = play(boot(generateUnoptimized(file)), BUTTONS);
    assert.ok(
      areFramesSame(rawFrames, play(boot(generatePreview(file)), BUTTONS)),
      JSON.stringify(drawing),
    );
  }
});

test("the preview reports the budget of the finished script including user code", () => {
  const file = { ...ONE_SWITCH, code: "int values[30];" };
  const { script, budget } = generateMeasuredPreview(file);
  assert.equal(script, generatePreview(file));
  assert.deepEqual(budget, estimateBudget(script));
});

test("oversized canvases produce a problem that explains how to reduce bytecode", () => {
  const pictureCount = 64;
  const parts = Array.from({ length: pictureCount }, (_, index) => ({
    kind: "picture",
    pixels: Array<string>(OLED_HEIGHT).fill("#".repeat(index).padEnd(OLED_WIDTH, ".")),
  }));
  assert.throws(
    () => generatePreview({ ...ONE_SWITCH, splash: { parts } }),
    (error) => {
      assert.ok(error instanceof MenuError);
      assert.deepEqual(
        error.problems.map(({ path }) => path),
        [[]],
      );
      assert.match(error.message, /bytecode.*65,519.*Remove pictures/);
      return true;
    },
  );
});

test("the last stack slot fits and one more refuses the script", () => {
  const { budget } = generateMeasuredPreview(ONE_SWITCH);
  const available = ZEN_LIMITS.stack - budget.stack;
  const withArray = (length: number) => ({ ...ONE_SWITCH, code: `int extra[${length}];` });
  const full = generateMeasuredPreview(withArray(available));
  assert.equal(full.budget.stack, ZEN_LIMITS.stack);
  assert.throws(() => generatePreview(withArray(available + 1)), /1 stack slot.*Remove variables/);
});

test("an array that exceeds the variable limit points to its declaration", () => {
  const code = `int extra[${ZEN_LIMITS.variables + 1}];`;
  assert.throws(
    () => generatePreview({ ...ONE_SWITCH, code }),
    (error) => {
      assert.ok(error instanceof MenuError);
      assert.deepEqual(error.problems[0]?.path, ["code", 0]);
      assert.match(error.message, /shorten arrays/);
      return true;
    },
  );
});
