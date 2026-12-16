import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../../src/generator/generate/menu-file.ts";
import { readLastFrame, areFramesSame } from "../../zen-input.ts";

const buildFile = (then: string): MenuFile => ({
  name: "Then",
  status: false,
  save: false,
  listEnds: "stop",
  drawing: { message: { shown: false } },
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      {
        menu: "More",
        items: [
          { switch: "Aim assist", id: "aim_assist" },
          { action: "Reset", do: "reset", then },
        ],
      },
      { switch: "Last", id: "last" },
    ],
  },
});

const RESET_BUTTONS = ["PS5_DOWN", "PS5_CROSS", "PS5_DOWN", "PS5_CROSS"] as const;

test("then back shows the screen above, home shows the first screen, stay keeps the screen and close hides the menu", () => {
  const upper = readLastFrame(generatePreview(buildFile("stay")), [
    "PS5_DOWN",
    "PS5_CROSS",
    "PS5_CIRCLE",
  ]);
  const back = readLastFrame(generatePreview(buildFile("back")), RESET_BUTTONS);
  const home = readLastFrame(generatePreview(buildFile("home")), RESET_BUTTONS);
  const stay = readLastFrame(generatePreview(buildFile("stay")), RESET_BUTTONS);
  const close = readLastFrame(generatePreview(buildFile("close")), RESET_BUTTONS);
  assert.ok(areFramesSame([back], [upper]));
  assert.ok(!areFramesSame([stay], [back]));
  assert.ok(close.every((pixel) => pixel === 0));
  assert.ok(!home.every((pixel) => pixel === 0));
});

test("a then that is not stay, back, home or close is refused with the choices", () => {
  assert.throws(
    () => generatePreview(buildFile("sideways")),
    /then: Pick one of "stay", "back", "home" or "close"/,
  );
});
