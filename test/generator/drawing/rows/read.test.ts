import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import { readResolvedMenu } from "../../../../src/generator/resolve/read.ts";
import type { MenuFile, DrawingItem } from "../../../../src/generator/generate/menu-file.ts";
import { KIND_NUMBER } from "../../../../src/generator/items/kinds.ts";
import { boot } from "../../../simulator/boot.ts";
import {
  captureLastStep,
  checkFrames,
  findFirstDifference,
  GLYPH_WIDTH,
  playSteps,
  readFrame,
  readPixel,
} from "../../frames.ts";
import type { Step } from "../../frames.ts";
import { buildMenuFile } from "../../layouts.ts";

const buildRowsFile = (items: DrawingItem[], drawing: MenuFile["drawing"] = {}) =>
  buildMenuFile("Rows", items, { drawing });

const SWITCHES = ["words", "checkbox", "toggle", "dot"].map((look, index) => ({
  switch: `Switch ${index}`,
  id: `switch_${index}`,
  look,
  default: index % 2 === 0,
}));

const SLIDERS = ["fill", "handle", "ticks", "segments"].map((look, index) => ({
  number: `Slider ${index}`,
  id: `slider_${index}`,
  bar: true,
  minimum: 0,
  maximum: 100,
  default: 30,
  look,
  limits: index === 1,
}));

const WALK: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_LEFT",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_UP",
];

test("the stripped script draws the same frames for every switch look", () => {
  checkFrames(
    buildRowsFile([...SWITCHES, { switch: "Own", id: "own", on: "Fast", off: "Slow" }]),
    WALK,
  );
  checkFrames(buildRowsFile([{ switch: "A", id: "a" }], { value: { switchLook: "toggle" } }), [
    "PS5_CROSS",
  ]);
});

test("a switch flips its mark and its own words", () => {
  for (const look of ["checkbox", "toggle", "dot"]) {
    const file = buildRowsFile([
      { switch: "A", id: "a", look },
      { switch: "B", id: "b" },
    ]);
    assert.notEqual(
      findFirstDifference(captureLastStep(file, []), captureLastStep(file, ["PS5_CROSS"])),
      null,
      look,
    );
  }
  const words = buildRowsFile([{ switch: "A", id: "a", on: "Fast", off: "Slow" }]);
  assert.match(generatePreview(words), /"Fast", "Slow"/);
  assert.throws(
    () => readResolvedMenu(buildRowsFile([{ switch: "A", id: "a", look: "toggle", on: "Yes" }])),
    /only shows with the words look/,
  );
});

test("the stripped script draws the same frames for every slider look", () => {
  checkFrames(buildRowsFile(SLIDERS), [
    ...WALK,
    { press: "PS5_RIGHT" },
    600,
    { release: "PS5_RIGHT" },
  ]);
  checkFrames(
    buildRowsFile([
      {
        number: "Power",
        id: "power",
        bar: true,
        minimum: 0,
        maximum: 100,
        default: 40,
        look: "big",
      },
      { switch: "A", id: "a" },
    ]),
    ["PS5_RIGHT", "PS5_DOWN", "PS5_UP", "PS5_LEFT"],
  );
});

test("a big slider takes several rows and follows its value", () => {
  const file = buildRowsFile([
    { number: "Power", id: "power", bar: true, minimum: 0, maximum: 100, default: 40, look: "big" },
    { switch: "A", id: "a" },
  ]);
  const [slider] = readResolvedMenu(file).items;
  assert.ok(slider && slider.span > 1);
  assert.notEqual(
    findFirstDifference(captureLastStep(file, []), captureLastStep(file, ["PS5_RIGHT"])),
    null,
  );
  assert.throws(
    () =>
      readResolvedMenu(
        buildRowsFile([{ number: "P", id: "p", minimum: 0, maximum: 9, look: "ticks" }]),
      ),
    /Turn on "bar"/,
  );
});

const RADIO = {
  choice: "Fire mode",
  id: "fire",
  look: "radio",
  options: ["Single", "Burst", "Auto"],
};

test("the stripped script draws the same frames for every radio mark", () => {
  for (const mark of ["dot", "filled", "check", "highlight"])
    checkFrames(
      buildRowsFile([
        { ...RADIO, mark },
        { switch: "A", id: "a" },
      ]),
      WALK,
    );
});

test("Cross, Left or Right on an option picks it", () => {
  const file = buildRowsFile([RADIO, { switch: "A", id: "a" }]);
  const toSecondOption = ["PS5_DOWN", "PS5_DOWN"];
  const picked = captureLastStep(file, [...toSecondOption, "PS5_CROSS"]);
  assert.notEqual(findFirstDifference(captureLastStep(file, toSecondOption), picked), null);
  assert.equal(
    findFirstDifference(picked, captureLastStep(file, [...toSecondOption, "PS5_RIGHT"])),
    null,
  );
  assert.equal(
    findFirstDifference(picked, captureLastStep(file, [...toSecondOption, "PS5_LEFT"])),
    null,
  );
  const menu = readResolvedMenu(file);
  assert.deepEqual(
    menu.items.filter((item) => item.kind === KIND_NUMBER.OPTION).map((item) => item.label),
    ["Single", "Burst", "Auto"],
  );
});

const NESTED = [
  {
    header: "Aim",
    fold: false,
    items: [
      { switch: "Assist", id: "assist", look: "checkbox" },
      {
        header: "More",
        fold: true,
        items: [
          { number: "Strength", id: "strength", minimum: 0, maximum: 10 },
          { switch: "Snap", id: "snap" },
        ],
      },
      { switch: "Track", id: "track" },
    ],
  },
  { switch: "Rapid", id: "rapid" },
];

test("the stripped script draws the same frames for nested folds and guides", () => {
  const steps: readonly Step[] = [
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_CROSS",
    "PS5_DOWN",
    "PS5_UP",
    "PS5_UP",
  ];
  checkFrames(buildRowsFile(NESTED), [...steps, "PS5_UP", "PS5_CROSS", "PS5_DOWN"]);
  checkFrames(buildRowsFile(NESTED, { list: { guide: true, indent: 12 } }), steps);
});

test("a fold inside a fold hides with its parent and keeps its own state", () => {
  const file = buildRowsFile(NESTED);
  const shut = captureLastStep(file, ["PS5_DOWN", "PS5_DOWN", "PS5_UP", "PS5_UP", "PS5_CROSS"]);
  const opened = captureLastStep(file, ["PS5_DOWN", "PS5_DOWN", "PS5_CROSS"]);
  assert.notEqual(findFirstDifference(shut, opened), null);
  const reopened = captureLastStep(file, [
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_CROSS",
    "PS5_UP",
    "PS5_UP",
    "PS5_CROSS",
    "PS5_CROSS",
    "PS5_DOWN",
    "PS5_DOWN",
  ]);
  assert.equal(findFirstDifference(opened, reopened), null);
});

test("Left and Right on a radio's label row step through its options", () => {
  const file = buildRowsFile([RADIO, { switch: "A", id: "a" }]);
  assert.equal(
    findFirstDifference(
      captureLastStep(file, ["PS5_RIGHT"]),
      captureLastStep(file, ["PS5_DOWN", "PS5_DOWN", "PS5_CROSS", "PS5_UP", "PS5_UP"]),
    ),
    null,
  );
});

test("segment boxes keep their whole outline and a line of space above the text", () => {
  const file = buildMenuFile("S", [
    { switch: "Above", id: "a" },
    { choice: "Mode", id: "m", options: ["On", "Off"], look: "segments" },
    { switch: "Below", id: "b" },
  ]);
  for (const steps of [[], ["PS5_DOWN"]]) {
    const zen = boot(generatePreview(file));
    const frame = readFrame(playSteps(zen, steps), -1);
    const offText = zen.display.textCalls.findLast((call) => call.text === "Off");
    assert.ok(offText);
    const ink = readPixel(frame, offText.x - 2, offText.y - 2);
    const textRight = offText.x + offText.text.length * GLYPH_WIDTH + 1;
    for (let x = offText.x - 2; x <= textRight; x++) {
      assert.equal(readPixel(frame, x, offText.y - 2), ink, `top line at x ${x}`);
      assert.equal(readPixel(frame, x, offText.y + 9), ink, `bottom line at x ${x}`);
      if (x > offText.x - 2 && x < textRight)
        assert.notEqual(readPixel(frame, x, offText.y - 1), ink, `space above the text at x ${x}`);
    }
    const onText = zen.display.textCalls.findLast((call) => call.text === "On");
    assert.ok(onText);
    const left = onText.x - 2 - Math.floor(GLYPH_WIDTH / 2);
    assert.notEqual(
      readPixel(frame, left + 1, onText.y + 3),
      ink,
      "a gap between the picked fill and its outline",
    );
    assert.equal(readPixel(frame, left, onText.y + 3), ink, "the picked segment's outline");
  }
});
