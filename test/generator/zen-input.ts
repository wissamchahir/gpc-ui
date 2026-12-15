import type { Zen } from "../../src/simulator/index.ts";
import { boot } from "../simulator/boot.ts";
import { requireValue } from "../require-value.ts";

const MENU_OPEN_SETTLE_MILLISECONDS = 30;
const BUTTON_SETTLE_MILLISECONDS = 20;
const HELD_READ_MILLISECONDS = 10;
const RELEASE_SETTLE_MILLISECONDS = 5;

export function open(zen: Zen): void {
  zen.press("PS5_L2");
  zen.run(MENU_OPEN_SETTLE_MILLISECONDS);
  zen.tap("PS5_OPTIONS");
  zen.release("PS5_L2");
  zen.run(MENU_OPEN_SETTLE_MILLISECONDS);
}

export function tapButtons(zen: Zen, ...buttons: readonly string[]): void {
  for (const button of buttons) {
    zen.tap(button);
    zen.run(BUTTON_SETTLE_MILLISECONDS);
  }
}

export function captureFrame(zen: Zen): Uint8Array {
  return Uint8Array.from(zen.oled);
}

export function play(zen: Zen, steps: readonly (string | number)[]): Uint8Array[] {
  const frames: Uint8Array[] = [];
  open(zen);
  frames.push(captureFrame(zen));
  for (const step of steps) {
    if (typeof step === "number") zen.run(step);
    else tapButtons(zen, step);
    frames.push(captureFrame(zen));
  }
  return frames;
}

export function readLastFrame(source: string, steps: readonly string[]): Uint8Array {
  return requireValue(play(boot(source), steps).at(-1));
}

export function readOutputsWhileHeld(
  zen: Zen,
  button: string,
  outputs: readonly string[],
): number[] {
  zen.press(button);
  zen.run(HELD_READ_MILLISECONDS);
  const values = outputs.map((output) => zen.readOutput(output));
  zen.release(button);
  zen.run(RELEASE_SETTLE_MILLISECONDS);
  return values;
}

export const isFrameSame = (left: Uint8Array, right: Uint8Array | undefined) =>
  left.every((pixel, position) => pixel === right?.[position]);

export const areFramesSame = (left: readonly Uint8Array[], right: readonly Uint8Array[]) =>
  left.length === right.length && left.every((frame, index) => isFrameSame(frame, right[index]));
