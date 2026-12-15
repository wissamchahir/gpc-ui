import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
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
import { TWO_SUBMENUS } from "../sample-menus.ts";
import { requireValue } from "../../require-value.ts";

const RANDOM_MULTIPLIER = 1664525;
const RANDOM_INCREMENT = 1013904223;
const RANDOM_SAMPLE_BITS = 24;
const RANDOM_SAMPLE_SHIFT = 8;
const RANDOM_SAMPLE_RANGE = 2 ** RANDOM_SAMPLE_BITS;
const RANDOM_SAMPLE_MASK = RANDOM_SAMPLE_RANGE - 1;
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

function createRandom(seed: number) {
  let state = seed | 0;
  const next = () => {
    state = (Math.imul(state, RANDOM_MULTIPLIER) + RANDOM_INCREMENT) | 0;
    return ((state >>> RANDOM_SAMPLE_SHIFT) & RANDOM_SAMPLE_MASK) / RANDOM_SAMPLE_RANGE;
  };
  return {
    next,
    pick: <Item>(list: readonly Item[]): Item =>
      requireValue(list[Math.floor(next() * list.length)]),
    pickInteger: (low: number, high: number) => low + Math.floor(next() * (high - low + 1)),
  };
}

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
