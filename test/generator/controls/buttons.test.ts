import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { tapButtons, captureFrame, areFramesSame } from "../zen-input.ts";
import { TWO_SUBMENUS } from "../sample-menus.ts";

const XBOX_BUTTONS: Readonly<Record<string, string>> = {
  PS5_CROSS: "XB1_A",
  PS5_CIRCLE: "XB1_B",
  PS5_L2: "XB1_LT",
  PS5_OPTIONS: "XB1_MENU",
  PS5_DOWN: "XB1_DOWN",
  PS5_UP: "XB1_UP",
  PS5_LEFT: "XB1_LEFT",
  PS5_RIGHT: "XB1_RIGHT",
};
const STEPS = [
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_UP",
  "PS5_LEFT",
  "PS5_CIRCLE",
] as const;

const applyController = (controller: string): MenuFile => ({ ...TWO_SUBMENUS, controller });

const OPEN_SETTLE_MILLISECONDS = 30;

const playWithMapping = (script: string, mapButton: (button: string) => string) => {
  const zen = boot(script);
  zen.press(mapButton("PS5_L2"));
  zen.run(OPEN_SETTLE_MILLISECONDS);
  zen.tap(mapButton("PS5_OPTIONS"));
  zen.release(mapButton("PS5_L2"));
  zen.run(OPEN_SETTLE_MILLISECONDS);
  const frames = [captureFrame(zen)];
  for (const button of STEPS) {
    tapButtons(zen, mapButton(button));
    frames.push(captureFrame(zen));
  }
  return frames;
};

const playstationScript = generatePreview(applyController("playstation"));
const xboxScript = generatePreview(applyController("xbox"));

test('with "controller": "xbox" the script uses the Xbox button names and no PlayStation ones', () => {
  assert.match(xboxScript, /XB1_A\b/);
  assert.match(xboxScript, /XB1_MENU\b/);
  assert.doesNotMatch(xboxScript, /PS5_/);
});

test("the default controller uses today's PS5 names", () => {
  assert.equal(generatePreview(TWO_SUBMENUS), playstationScript);
  assert.doesNotMatch(playstationScript, /XB1_/);
});

test("the Xbox script draws the same frames, pressed with Xbox names", () => {
  assert.ok(
    areFramesSame(
      playWithMapping(playstationScript, (button) => button),
      playWithMapping(xboxScript, (button) => XBOX_BUTTONS[button] ?? button),
    ),
  );
});

test("a controller that is not supported is refused with the choices", () => {
  assert.throws(() => generatePreview(applyController("switch")), /playstation.*xbox/);
});
