import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import {
  captureLastStep,
  checkFrames,
  countLit,
  findFirstDifference,
  readPixel,
} from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const LAST_PIXEL = SCREEN_WIDTH * SCREEN_HEIGHT - 1;
const ROW_HEIGHT = 12;

const countLitInRow = (frame: Uint8Array, y: number) =>
  countLit(frame, { left: 0, top: y, right: SCREEN_WIDTH, bottom: y + 1 });

function buildConfirmFile(
  drawing: MenuFile["drawing"],
  words?: Record<string, string>,
  question = "Reset everything?",
): MenuFile {
  const items = [
    { action: "Reset all", do: "reset", confirm: question },
    { switch: "Rapid fire", id: "rapid" },
  ];
  return buildMenuFile("Confirm", items, {
    listEnds: "stop",
    ...(words ? { words } : {}),
    drawing,
  });
}

test("the stripped script draws the same frames for every confirmation layout", () => {
  for (const dialogLayout of ["box", "screen", "framedScreen"])
    for (const answerLayout of ["sideBySide", "stacked"])
      checkFrames(
        buildConfirmFile({
          dialog: { layout: dialogLayout },
          answer: { layout: answerLayout, style: "plain" },
          picked: { style: "border" },
        }),
        ["PS5_CROSS", "PS5_DOWN", "PS5_UP", "PS5_RIGHT", "PS5_LEFT", "PS5_CIRCLE"],
      );
});

test("a confirmation on the whole screen hides the menu, and a framed one has a border", () => {
  const [plain] = captureLastStep(buildConfirmFile({ dialog: { layout: "screen" } }), [
    "PS5_CROSS",
  ]);
  const [framed] = captureLastStep(buildConfirmFile({ dialog: { layout: "framedScreen" } }), [
    "PS5_CROSS",
  ]);
  assert.equal(plain[0], 0);
  assert.equal(plain[LAST_PIXEL], 0);
  assert.equal(framed[0], 1);
  assert.equal(framed[LAST_PIXEL], 1);
});

test("Down picks the second of stacked answers, like starting on No", () => {
  const stacked = { answer: { layout: "stacked" } };
  const down = captureLastStep(buildConfirmFile(stacked), ["PS5_CROSS", "PS5_DOWN"]);
  const startNo = captureLastStep(buildConfirmFile({ ...stacked, dialog: { start: "no" } }), [
    "PS5_CROSS",
  ]);
  assert.equal(findFirstDifference(down, startNo), null);
});

test("the picked look moves to the other answer", () => {
  const drawing = { answer: { style: "border" }, picked: { style: "filled" } };
  const yes = captureLastStep(buildConfirmFile(drawing), ["PS5_CROSS"]);
  const no = captureLastStep(buildConfirmFile(drawing), ["PS5_CROSS", "PS5_RIGHT"]);
  assert.notEqual(findFirstDifference(yes, no), null);
  const back = captureLastStep(buildConfirmFile(drawing), ["PS5_CROSS", "PS5_RIGHT", "PS5_LEFT"]);
  assert.equal(findFirstDifference(yes, back), null);
});

test("the answers use the menu's words for yes and no", () => {
  const script = generatePreview(buildConfirmFile({}, { yes: "Sure", no: "Nope" }));
  assert.match(script, /"Sure"/);
  assert.match(script, /"Nope"/);
  assert.doesNotMatch(script, /"Yes"/);
});

const buildShortConfirmFile = (drawing: MenuFile["drawing"], words?: Record<string, string>) =>
  buildConfirmFile(drawing, words, "Reset?");

test("question align left, center and right each place the question differently", () => {
  const [left] = captureLastStep(buildShortConfirmFile({ question: { align: "left" } }), [
    "PS5_CROSS",
  ]);
  const [center] = captureLastStep(buildShortConfirmFile({ question: { align: "center" } }), [
    "PS5_CROSS",
  ]);
  const [right] = captureLastStep(buildShortConfirmFile({ question: { align: "right" } }), [
    "PS5_CROSS",
  ]);
  const [plain] = captureLastStep(buildShortConfirmFile({}), ["PS5_CROSS"]);
  assert.notEqual(findFirstDifference([left], [center]), null);
  assert.notEqual(findFirstDifference([center], [right]), null);
  assert.equal(findFirstDifference([plain], [center]), null);
});

test("the dialog box covers whole rows, so no row shows cut in half above or below it", () => {
  const [frame] = captureLastStep(buildShortConfirmFile({}), ["PS5_CROSS"]);
  assert.equal(
    countLitInRow(frame, ROW_HEIGHT),
    SCREEN_WIDTH,
    "the box's top border is the first row's top",
  );
  for (let y = 13; y < 18; y++)
    assert.equal(countLitInRow(frame, y), 2, `row ${y} inside the box is blank`);
});

test("large stacked answers on the whole screen shrink so they don't cover the question", () => {
  const file = buildConfirmFile({
    dialog: { layout: "framedScreen" },
    question: { fontSize: "large" },
    answer: { fontSize: "large", layout: "stacked" },
  });
  const [frame] = captureLastStep(file, ["PS5_CROSS"]);
  for (let y = 2; y < 13; y++) {
    const litCount = countLit(frame, { left: 40, top: y, right: 88, bottom: y + 1 });
    assert.ok(litCount < 30, `row ${y} holds the question, not an answer box`);
  }
  checkFrames(file, ["PS5_CROSS", "PS5_DOWN"]);
});

test("answers widen to fit longer words", () => {
  const file = buildConfirmFile({}, { yes: "Confirm", no: "Cancel" });
  const [frame] = captureLastStep(file, ["PS5_CROSS"]);
  assert.ok(frame.some(Boolean));
  checkFrames(file, ["PS5_CROSS", "PS5_RIGHT"]);
});

test("a confirmation has a border on every side and ends on a row edge", () => {
  const items = [1, 2, 3, 4, 5, 6].map((number) => ({
    action: `Action ${number}`,
    id: `run_${number}`,
    confirm: `Run action ${number}?`,
  }));
  for (const [count, steps] of [
    [1, ["PS5_CROSS"]],
    [6, ["PS5_DOWN", "PS5_DOWN", "PS5_CROSS"]],
  ] satisfies [number, Step[]][]) {
    const file: MenuFile = {
      name: "Actions",
      status: false,
      menu: { title: "ACTIONS", items: items.slice(0, count) },
    };
    const [frame] = captureLastStep(file, steps);
    const borderRows = Array.from({ length: SCREEN_HEIGHT }, (_, y) => y).filter(
      (y) => countLitInRow(frame, y) === SCREEN_WIDTH,
    );
    assert.equal(borderRows.length, 2, "a top and a bottom border");
    const [top, bottom] = borderRows;
    assert.ok(bottom !== undefined);
    assert.equal(top, ROW_HEIGHT, "the box starts at the first row's top edge");
    assert.equal((bottom + 1 - top) % ROW_HEIGHT, 0, "the box ends on a row edge");
    for (let y = top; y <= bottom; y++) {
      assert.equal(frame[y * SCREEN_WIDTH], 1, `left border at ${y}`);
      assert.equal(readPixel(frame, SCREEN_WIDTH - 1, y), 1, `right border at ${y}`);
    }
    if (count > 1)
      assert.equal(
        countLit(frame, { left: 0, top: bottom + 1, right: 120, bottom: bottom + 2 }),
        0,
        "the row below starts whole, with its blank top",
      );
  }
});
