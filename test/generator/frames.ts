import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../src/generator/generate/preview.ts";
import { joinUserCode, readUserCode } from "../../src/generator/generate/user-code.ts";
import { generateUnoptimized } from "../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../src/generator/generate/menu-file.ts";
import { findConstantValue } from "../../src/simulator/device/constants.ts";
import type { Zen } from "../../src/simulator/index.ts";
import { boot } from "../simulator/boot.ts";
import { captureFrame, open } from "./zen-input.ts";
import { requireValue } from "../require-value.ts";

export type Step =
  | string
  | number
  | { readonly press: string }
  | { readonly release: string }
  | { readonly set: string; readonly value: number };

const INPUT_SETTLE_TIME = 20;
const SCREEN_WIDTH = 128;

export const GLYPH_WIDTH = 7;
export const FONT_SIZES = ["small", "medium", "large"] as const;

export const UP = "PS5_UP";
export const DOWN = "PS5_DOWN";
export const LEFT = "PS5_LEFT";
export const RIGHT = "PS5_RIGHT";
export const CROSS = "PS5_CROSS";
export const CIRCLE = "PS5_CIRCLE";

export const REOPEN_STEPS: readonly Step[] = [
  { press: "PS5_L2" },
  "PS5_OPTIONS",
  { release: "PS5_L2" },
];

export interface Area {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export const readPixel = (frame: Uint8Array, x: number, y: number): number =>
  requireValue(frame[y * SCREEN_WIDTH + x]);

export const readMenuFlag = (zen: Zen) => zen.readVariable("is_menu_open");

export function countLit(frame: Uint8Array, area: Area): number {
  let lit = 0;
  for (let y = area.top; y < area.bottom; y++)
    for (let x = area.left; x < area.right; x++) lit += readPixel(frame, x, y);
  return lit;
}

function readConstantValue(name: string): number {
  const value = findConstantValue(name);
  assert.ok(value !== undefined, `Unknown constant ${name}`);
  return value;
}

export function startZen(file: MenuFile): Zen {
  const zen = boot(generatePreview(file));
  open(zen);
  return zen;
}

function applyStep(zen: Zen, step: Step): void {
  if (typeof step === "number") {
    zen.run(step);
    return;
  }
  if (typeof step === "string") {
    zen.tap(step);
    zen.run(INPUT_SETTLE_TIME);
    return;
  }
  if ("press" in step) {
    zen.press(step.press);
    return;
  }
  if ("set" in step) {
    zen.setInput(readConstantValue(step.set), step.value);
    zen.run(INPUT_SETTLE_TIME);
    return;
  }
  zen.release(step.release);
}

type Frames = [Uint8Array, ...Uint8Array[]];

export function playFromCurrentScreen(zen: Zen, steps: readonly Step[]): Frames {
  const frames: Frames = [captureFrame(zen)];
  for (const step of steps) {
    applyStep(zen, step);
    frames.push(captureFrame(zen));
  }
  return frames;
}

export function playSteps(zen: Zen, steps: readonly Step[]): Frames {
  open(zen);
  return playFromCurrentScreen(zen, steps);
}

export function readFrame(frames: readonly Uint8Array[], index: number): Uint8Array {
  const frame = frames.at(index);
  assert.ok(frame, `Expected frame ${index} in a sequence of ${frames.length}`);
  return frame;
}

export function captureLastStep(file: MenuFile, steps: readonly Step[]): [Uint8Array] {
  return [readFrame(playSteps(boot(generatePreview(file)), steps), -1)];
}

export const findFirstDifference = (left: readonly Uint8Array[], right: readonly Uint8Array[]) => {
  if (left.length !== right.length) return `${left.length} frames against ${right.length}`;
  const index = left.findIndex((frame, position) => {
    const expected = readFrame(right, position);
    return frame.some((pixel, offset) => pixel !== expected[offset]);
  });
  return index < 0 ? null : `frame ${index} differs`;
};

export function checkFrames(file: MenuFile, steps: readonly Step[], play = playSteps) {
  const user = readUserCode(file.code);
  const rawScript = generateUnoptimized(file);
  const expected = play(boot(joinUserCode(rawScript, user).text), steps);
  const actual = play(boot(generatePreview(file)), steps);
  assert.ok(
    actual.some((frame) => frame.some(Boolean)),
    "screen stayed blank",
  );
  assert.equal(findFirstDifference(expected, actual), null);
}

export interface Case {
  readonly name: string;
  readonly file: MenuFile;
  readonly steps: readonly Step[];
}

export function testStrippedFrames(cases: readonly Case[]): void {
  for (const { name, file, steps } of cases)
    void test(`the stripped script draws the same frames for ${name}`, () => {
      checkFrames(file, steps);
    });
}
