import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { MenuError } from "../../../src/generator/menu/error.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import type { Zen } from "../../../src/simulator/index.ts";
import { boot } from "../../simulator/boot.ts";
import { open, tapButtons, captureFrame, readOutputsWhileHeld } from "../zen-input.ts";
import { ONE_SWITCH, TWO_SUBMENUS } from "../sample-menus.ts";

const USER_CODE_LABEL = "your code";
const SETTING_OUTPUTS = ["PS5_L3", "PS5_R3", "PS5_TOUCH"] as const;

const readLibraryPart = (script: string) => script.slice(0, script.indexOf(USER_CODE_LABEL));
const readUserPart = (script: string) => script.slice(script.indexOf(USER_CODE_LABEL));

const NEIGHBOR = `
int near;
int far;
int unused_first;
int unused_second = 7;
init { far = 41; }
main {
    near = near[1] + 1;
    if (get_ival(PS5_SQUARE)) set_val(PS5_L3, near);
}
`;

test("your code keeps every variable, in the order you wrote them, even the unused ones", () => {
  const script = generatePreview({ ...ONE_SWITCH, code: NEIGHBOR });
  const lines = script
    .split("\n")
    .filter((line) => /^int (near|far|unused_first|unused_second)\b/.test(line));
  assert.deepEqual(lines, ["int near;", "int far;", "int unused_first;", "int unused_second = 7;"]);
  assert.ok(script.includes(NEIGHBOR.trim()), "your code is copied as written");
});

test("your code can read the variable after its own through an out of range index", () => {
  const zen = boot(generatePreview({ ...ONE_SWITCH, code: NEIGHBOR }));
  zen.run(10);
  zen.press("PS5_SQUARE");
  zen.run(5);
  assert.equal(zen.readOutput("PS5_L3"), 42);
});

test("your code and the menu share nothing by accident", () => {
  const file: MenuFile = {
    ...TWO_SUBMENUS,
    code: "int first_visible_row;\nmain { first_visible_row = 3; }",
  };
  const script = generatePreview(file);
  assert.ok(/\nint first_visible_row;/.test(readUserPart(script)));
  assert.ok(!/\bint first_visible_row\b/.test(readLibraryPart(script)));
  const zen = boot(script);
  open(zen);
  tapButtons(zen, "PS5_DOWN");
  assert.ok(zen.oled.some((pixel) => pixel));
});

test("a setting your code writes shows on the menu, so the menu never folds it away", () => {
  const tapAndCaptureFrame = (zen: Zen, buttons: readonly string[]) => {
    open(zen);
    tapButtons(zen, ...buttons);
    return captureFrame(zen);
  };
  const byCode = tapAndCaptureFrame(
    boot(generatePreview({ ...TWO_SUBMENUS, code: "main { setting[RAPID_FIRE] = 1; }" })),
    ["PS5_DOWN", "PS5_CROSS"],
  );
  const byHand = tapAndCaptureFrame(boot(generatePreview(TWO_SUBMENUS)), [
    "PS5_DOWN",
    "PS5_CROSS",
    "PS5_CROSS",
  ]);
  assert.deepEqual(byCode, byHand);
});

test("a menu variable your code reads is kept even when the menu itself never needs it", () => {
  const script = generatePreview({
    ...ONE_SWITCH,
    code: "main { if (cursor == 0 && menu_open_check()) set_val(PS5_L3, 1); }\nfunction menu_open_check() { return is_menu_open; }",
  });
  assert.ok(/\bint cursor\b/.test(readLibraryPart(script)));
  boot(script);
});

const READ_ALL = `
main {
    if (get_ival(PS5_SQUARE)) {
        set_val(PS5_L3, setting[RAPID_FIRE]);
        set_val(PS5_R3, setting[FIRE_DELAY]);
        set_val(PS5_TOUCH, setting[MODE]);
    }
}
`;

const ALL_KINDS: MenuFile = {
  name: "Kinds",
  status: false,
  save: false,
  listEnds: "stop",
  code: READ_ALL,
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire", default: true },
      { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 60 },
      { choice: "Mode", id: "mode", options: ["A", "B", "C"], default: "B" },
    ],
  },
};

const bootAndReadSettings = (script: string) => {
  const zen = boot(script);
  zen.run(10);
  return readOutputsWhileHeld(zen, "PS5_SQUARE", SETTING_OUTPUTS);
};

test("your code reads a switch, a number and a choice as setting[ID]", () => {
  assert.deepEqual(bootAndReadSettings(generatePreview(ALL_KINDS)), [1, 60, 1]);
});

test("your code sees the value the menu changed, after stripping", () => {
  const zen = boot(generatePreview(ALL_KINDS));
  open(zen);
  tapButtons(zen, "PS5_CROSS", "PS5_DOWN", "PS5_RIGHT", "PS5_DOWN", "PS5_RIGHT", "PS5_CIRCLE");
  assert.deepEqual(readOutputsWhileHeld(zen, "PS5_SQUARE", SETTING_OUTPUTS), [0, 65, 2]);
});

const readCodeProblems = (code: string) => {
  try {
    generatePreview({ ...ONE_SWITCH, code });
  } catch (error) {
    if (error instanceof MenuError) return error.problems;
    throw error;
  }
  return [];
};

test("a script that reads an id without setting[] is refused as a problem in your code", () => {
  assert.deepEqual(readCodeProblems("main { if (rapid_fire) set_val(PS5_R2, 100); }"), [
    {
      path: ["code", 0],
      message: "'rapid_fire' is not defined. The menu's value for it is setting[RAPID_FIRE].",
    },
  ]);
  assert.deepEqual(readCodeProblems("main { if (unknown_thing) set_val(PS5_R2, 100); }"), [
    {
      path: ["code", 0],
      message:
        "'unknown_thing' is not defined. The menu's values are read as setting[ID], with the id in capitals, like setting[RAPID_FIRE].",
    },
  ]);
});

test("your own main and init sit beside the menu's, as two sections the Zen merges, and both run", () => {
  const code =
    "int far;\ninit { far = 41; }\nmain {\n    if (get_ival(PS5_SQUARE)) set_val(PS5_L3, far);\n}";
  const script = generatePreview({ ...TWO_SUBMENUS, code });
  assert.equal(script.match(/^init \{/gm)?.length, 1 + 1);
  assert.equal(script.match(/^main \{/gm)?.length, 1 + 1);
  assert.ok(script.includes(code));
  const opened = boot(script);
  open(opened);
  assert.ok(opened.oled.some((pixel) => pixel !== 0));
  const zen = boot(script);
  zen.press("PS5_SQUARE");
  zen.run(10);
  assert.equal(zen.readOutput("PS5_L3"), 41);
});

test("a menu with no init of its own still takes yours", () => {
  const script = generatePreview({
    ...ONE_SWITCH,
    code: "int far;\ninit { far = 7; }\nmain { if (get_ival(PS5_SQUARE)) set_val(PS5_L3, far); }",
  });
  const zen = boot(script);
  zen.press("PS5_SQUARE");
  zen.run(10);
  assert.equal(zen.readOutput("PS5_L3"), 7);
});

test("parse errors give the original line for each problem", () => {
  assert.deepEqual(readCodeProblems(["", "main {", " x = ;", " /*"].join("\n")), [
    { path: ["code", 3], message: "Unterminated block comment." },
    { path: ["code", 2], message: "Expected expression got ';'." },
  ]);
});
