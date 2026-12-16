import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import type { Value } from "../../../src/generator/options/catalog.ts";
import type { Zen } from "../../../src/simulator/index.ts";
import { boot } from "../../simulator/boot.ts";
import { open, tapButtons } from "../zen-input.ts";
import { TWO_SUBMENUS, SWITCH_NUMBER_CHOICE } from "../sample-menus.ts";
import {
  checkFrames,
  CIRCLE,
  CROSS,
  DOWN,
  readMenuFlag,
  REOPEN_STEPS,
  RIGHT,
  startZen,
} from "../frames.ts";
import type { Step } from "../frames.ts";
import { MENU_TITLE, RAPID_FIRE } from "../layouts.ts";

const buildFileWithControls = (
  controls: Record<string, Value>,
  file: MenuFile = SWITCH_NUMBER_CHOICE,
): MenuFile => ({ ...file, drawing: { ...file.drawing, controls } });

const BUTTONS = buildFileWithControls({
  open: "TOUCH",
  openWith: "R2",
  select: "CIRCLE",
  back: "CROSS",
  up: "L1",
  down: "R1",
  valueLeft: "SQUARE",
  valueRight: "TRIANGLE",
  pageLeft: "L3",
  pageRight: "R3",
  reset: "SHARE",
});
const STYLES = buildFileWithControls({
  backFires: "release",
  selectFires: "doubleTap",
  closeFires: "hold",
  closeHold: 800,
  valueRightWith: "R1",
});
const REPEAT = buildFileWithControls({ repeat: true });
const SHOULD_BLOCK_MENU_CONTROLS = buildFileWithControls({ block: "menu" });
const BLOCK_NONE = buildFileWithControls({ block: "none" });

const buildChordSteps = (held: string, pressed: string): Step[] => [
  { press: held },
  pressed,
  { release: held },
];
const buildHoldSteps = (button: string, milliseconds: number): Step[] => [
  { press: button },
  milliseconds,
  { release: button },
];
const PLAIN_STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_LEFT",
  "PS5_UP",
  "PS5_CROSS",
  "PS5_CIRCLE",
];

const CASES: readonly {
  readonly name: string;
  readonly file: MenuFile;
  readonly steps: readonly Step[];
}[] = [
  {
    name: "controls-buttons",
    file: BUTTONS,
    steps: [
      ...buildChordSteps("PS5_R2", "PS5_TOUCH"),
      "PS5_R1",
      "PS5_CIRCLE",
      "PS5_R1",
      "PS5_TRIANGLE",
      "PS5_SQUARE",
      "PS5_SQUARE",
      "PS5_R1",
      "PS5_TRIANGLE",
      "PS5_L1",
      "PS5_DOWN",
      "PS5_CIRCLE",
      "PS5_CROSS",
    ],
  },
  {
    name: "controls-styles",
    file: STYLES,
    steps: [
      "PS5_CROSS",
      400,
      "PS5_CROSS",
      "PS5_CROSS",
      "PS5_DOWN",
      "PS5_RIGHT",
      { press: "PS5_R1" },
      "PS5_RIGHT",
      { release: "PS5_R1" },
      "PS5_LEFT",
      { press: "PS5_CIRCLE" },
      100,
      { release: "PS5_CIRCLE" },
      20,
      ...REOPEN_STEPS,
      ...buildHoldSteps("PS5_OPTIONS", 500),
      ...buildHoldSteps("PS5_OPTIONS", 1200),
    ],
  },
  {
    name: "controls-repeat",
    file: REPEAT,
    steps: [
      "PS5_DOWN",
      ...buildHoldSteps("PS5_RIGHT", 1200),
      ...buildHoldSteps("PS5_LEFT", 2000),
      "PS5_RIGHT",
      ...buildHoldSteps("PS5_DOWN", 700),
      ...buildHoldSteps("PS5_UP", 500),
      "PS5_CIRCLE",
    ],
  },
  { name: "controls-block-menu", file: SHOULD_BLOCK_MENU_CONTROLS, steps: PLAIN_STEPS },
  { name: "controls-block-none", file: BLOCK_NONE, steps: PLAIN_STEPS },
];

for (const { name, file, steps } of CASES) {
  test(`the stripped script draws the same frames for ${name}`, () => {
    checkFrames(file, steps);
  });
}

const isTextOnScreen = (zen: Zen, text: string) =>
  zen.readScreenText().some((line) => line.includes(text));

test("the default controls, written out, make the same script as no controls", () => {
  const written = buildFileWithControls({
    open: "OPTIONS",
    openWith: "L2",
    openFires: "press",
    back: "CIRCLE",
    select: "CROSS",
    up: "UP",
    down: "DOWN",
    repeat: false,
    block: "all",
  });
  assert.equal(generatePreview(written), generatePreview(SWITCH_NUMBER_CHOICE));
  assert.equal(
    generatePreview(buildFileWithControls({}, TWO_SUBMENUS)),
    generatePreview(TWO_SUBMENUS),
  );
});

test("Xbox button names mean the PlayStation buttons in the same place", () => {
  assert.equal(
    generatePreview(
      buildFileWithControls({ select: "B", back: "A", openWith: "LT", pageRight: "RB" }),
    ),
    generatePreview(
      buildFileWithControls({ select: "CIRCLE", back: "CROSS", openWith: "L2", pageRight: "R1" }),
    ),
  );
});

test('the old "open" and "controls" keys still choose the buttons', () => {
  const old: MenuFile = {
    ...SWITCH_NUMBER_CHOICE,
    open: "R2",
    controls: { menu: "TOUCH", accept: "CIRCLE", back: "CROSS", previous: "L3", next: "R3" },
  };
  assert.equal(
    generatePreview(old),
    generatePreview(
      buildFileWithControls({
        open: "TOUCH",
        openWith: "R2",
        select: "CIRCLE",
        back: "CROSS",
        pageLeft: "L3",
        pageRight: "R3",
      }),
    ),
  );
  assert.equal(
    generatePreview({ ...old, drawing: { controls: { openWith: "L1" } } }),
    generatePreview(
      buildFileWithControls({
        open: "TOUCH",
        openWith: "L1",
        select: "CIRCLE",
        back: "CROSS",
        pageLeft: "L3",
        pageRight: "R3",
      }),
    ),
  );
});

test("two actions on one button are refused, unless one fires on release and the other on hold", () => {
  assert.throws(
    () => generatePreview(buildFileWithControls({ select: "CIRCLE" })),
    /"back" and "select" are both CIRCLE/,
  );
  assert.throws(
    () => generatePreview(buildFileWithControls({ up: "L1" })),
    /"up" and "pageLeft" are both L1/,
  );
  assert.throws(
    () => generatePreview(buildFileWithControls({ openWith: "OPTIONS" })),
    /"open" is held with its own button/,
  );
  assert.throws(
    () => generatePreview(buildFileWithControls({ repeat: true, repeatFastAfter: 200 })),
    /repeatFastAfter/,
  );
  assert.throws(
    () => generatePreview(buildFileWithControls({ select: "DPAD" })),
    /drawing controls select: Use "UP"/,
  );
  const nested: MenuFile = {
    ...SWITCH_NUMBER_CHOICE,
    menu: {
      title: MENU_TITLE,
      items: [
        {
          menu: "More",
          items: [RAPID_FIRE],
          screenDrawing: { controls: { select: "CIRCLE" } },
        },
      ],
    },
  };
  assert.throws(() => generatePreview(nested), /can't be set on a screen. Set it on the menu/);
  assert.doesNotThrow(() =>
    generatePreview(
      buildFileWithControls({
        back: "CIRCLE",
        backFires: "release",
        close: "CIRCLE",
        closeFires: "hold",
      }),
    ),
  );
});

test("a held modifier keeps the plain button from firing too", () => {
  const zen = startZen(buildFileWithControls({ pageRight: "RIGHT", pageRightWith: "L2" }));
  tapButtons(zen, DOWN);
  zen.press("PS5_L2");
  zen.tap(RIGHT);
  zen.release("PS5_L2");
  zen.run(20);
  assert.ok(isTextOnScreen(zen, "60"));
  tapButtons(zen, RIGHT);
  assert.ok(isTextOnScreen(zen, "65"));
});

test("the game sees all, some or none of the buttons while the menu is open", () => {
  const readSeenInputs = (file: MenuFile) => {
    const zen = startZen(file);
    zen.press(CROSS);
    zen.press("PS5_R2");
    zen.run(30);
    return [zen.readOutput(CROSS), zen.readOutput("PS5_R2")];
  };
  assert.deepEqual(readSeenInputs(SWITCH_NUMBER_CHOICE), [0, 0]);
  assert.deepEqual(readSeenInputs(SHOULD_BLOCK_MENU_CONTROLS), [0, 100]);
  assert.deepEqual(readSeenInputs(BLOCK_NONE), [100, 100]);
});

test("a held direction repeats after the first delay and speeds up", () => {
  const zen = startZen(
    buildFileWithControls({
      repeat: true,
      repeatDelay: 300,
      repeatEvery: 100,
      repeatFastEvery: 50,
      repeatFastAfter: 800,
      repeatFastStep: 1,
    }),
  );
  tapButtons(zen, DOWN);
  const readFireDelay = () => {
    const texts = zen.readScreenText();
    return Number(texts[texts.indexOf("Fire delay") + 1]);
  };
  zen.press(RIGHT);
  zen.run(250);
  assert.equal(readFireDelay(), 65);
  zen.run(500);
  assert.equal(readFireDelay(), 90);
  zen.run(500);
  assert.equal(readFireDelay(), 135);
  zen.release(RIGHT);
});

test("a hold fires once when the time is reached, and a double tap needs two quick presses", () => {
  const zen = startZen(
    buildFileWithControls({
      selectFires: "hold",
      selectHold: 600,
      backFires: "doubleTap",
      doubleTap: 250,
    }),
  );
  zen.press(CROSS);
  zen.run(550);
  assert.ok(isTextOnScreen(zen, "OFF"));
  zen.run(100);
  assert.ok(isTextOnScreen(zen, "ON"));
  zen.run(2000);
  zen.release(CROSS);
  zen.run(20);
  assert.ok(isTextOnScreen(zen, "ON"));
  zen.tap(CIRCLE);
  zen.run(400);
  assert.equal(readMenuFlag(zen), 1);
  zen.tap(CIRCLE);
  zen.run(100);
  tapButtons(zen, CIRCLE);
  assert.equal(readMenuFlag(zen), 0);
});

test("idle close waits while a button the menu reads is held, wherever controls put it", () => {
  const file: MenuFile = { ...buildFileWithControls({ up: "L3", down: "R3" }), closeAfter: 2 };
  const script = generatePreview(file);
  const zen = boot(script);
  open(zen);
  zen.press("PS5_L3");
  zen.run(3000);
  assert.equal(readMenuFlag(zen), 1);
  zen.release("PS5_L3");
  zen.run(2100);
  assert.equal(readMenuFlag(zen), 0);
});

test("a menu with a hold action refuses select on release, hold or double tap", () => {
  const holding: MenuFile = {
    ...SWITCH_NUMBER_CHOICE,
    menu: {
      title: MENU_TITLE,
      items: [{ action: "Reset", do: "reset", hold: true }, RAPID_FIRE],
    },
  };
  for (const fires of ["release", "hold", "doubleTap"])
    assert.throws(
      () => generatePreview(buildFileWithControls({ selectFires: fires }, holding)),
      /Select fires on .*hold action/,
    );
  assert.doesNotThrow(() =>
    generatePreview(buildFileWithControls({ select: "CIRCLE", back: "CROSS" }, holding)),
  );
});
