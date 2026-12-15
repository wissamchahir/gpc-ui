import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { joinUserCode, readUserCode } from "../../../src/generator/generate/user-code.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import { boot } from "../../simulator/boot.ts";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import {
  CIRCLE,
  CROSS,
  DOWN,
  UP,
  findFirstDifference,
  playSteps,
  readFrame,
  testStrippedFrames,
} from "../frames.ts";
import type { Case } from "../frames.ts";
import { buildMenuFile, RAPID_FIRE } from "../layouts.ts";

const buildMenu = (...items: DrawingItem[]): MenuFile =>
  buildMenuFile("Test", items, { listEnds: "stop" });

const CASES: readonly Case[] = [
  { name: "blank", file: buildMenu(), steps: ["PS5_CROSS"] },
  {
    name: "digits",
    file: buildMenu({ number: "Count", id: "count", minimum: 0, maximum: 30000, default: 1500 }),
    steps: [
      "PS5_CROSS",
      "PS5_LEFT",
      "PS5_UP",
      "PS5_RIGHT",
      "PS5_DOWN",
      "PS5_CROSS",
      "PS5_CROSS",
      "PS5_UP",
      "PS5_CIRCLE",
    ],
  },
  {
    name: "result",
    file: buildMenu({
      text: "Saved",
      look: "result",
      icon: "tick",
      body: "Profile saved",
      button: "Done",
    }),
    steps: ["PS5_CROSS", "PS5_CROSS", "PS5_CROSS", "PS5_CIRCLE"],
  },
  {
    name: "live-dashboard",
    file: {
      ...buildMenu({
        dashboard: "Stats",
        tiles: [{ label: "Heat", value: "heat", bar: [0, 100], span: 2 }],
      }),
      code: "int heat;\nmain { heat = abs(get_ival(PS5_RX)); }",
    },
    steps: [
      "PS5_CROSS",
      { set: "PS5_RX", value: 55 },
      { set: "PS5_RX", value: -100 },
      "PS5_CIRCLE",
    ],
  },
  {
    name: "live-table",
    file: {
      ...buildMenu({
        table: "Live",
        columns: ["Name", "Value"],
        rows: [["Time", { value: "elapsed", unit: "s" }]],
      }),
      code: "int elapsed;\nmain { elapsed = get_ival(PS5_LX); }",
    },
    steps: [
      "PS5_CROSS",
      { set: "PS5_LX", value: 12 },
      { set: "PS5_LX", value: -100 },
      "PS5_CIRCLE",
    ],
  },
];

testStrippedFrames(CASES);

test("two dashboards and a live table show changing game values", () => {
  const file: MenuFile = {
    ...buildMenu(
      { dashboard: "Status", frame: true, tiles: [{ label: "Walk", value: "walk" }] },
      { dashboard: "Stats", tiles: [{ label: "Heat", value: "heat", bar: [0, 100], span: 2 }] },
      { table: "Odds", columns: ["Roll", "Odds"], rows: [["Two", "1/36"]] },
      {
        table: "Live",
        columns: ["Name", "Value"],
        rows: [["Heat", { value: "heat", bar: [0, 100] }]],
      },
    ),
    code: "int walk;\nint heat;\nmain { walk = abs(get_ival(PS5_LX)); heat = abs(get_ival(PS5_RX)); }",
  };
  const steps = [
    CROSS,
    { set: "PS5_LX", value: 44 },
    CIRCLE,
    DOWN,
    CROSS,
    { set: "PS5_RX", value: 65 },
    DOWN,
    CIRCLE,
    DOWN,
    DOWN,
    CROSS,
    { set: "PS5_RX", value: -77 },
    CIRCLE,
  ];
  const frames = playSteps(boot(generatePreview(file)), steps);
  const rawScript = generateUnoptimized(file);
  const userCode = readUserCode(file.code);
  assert.ok(userCode);
  const joinedScript = joinUserCode(rawScript, userCode).text;
  assert.equal(findFirstDifference(playSteps(boot(joinedScript), steps), frames), null);
  for (const index of [1, 5, 11])
    assert.notDeepEqual(readFrame(frames, index), readFrame(frames, index + 1));
});

const buildResult = (title: string, icon: string): DrawingItem => ({
  text: title,
  look: "result",
  icon,
  body: `${title} saved`,
  button: "Done",
});

const RESULTS: readonly DrawingItem[] = [
  buildResult("Profile", "tick"),
  buildResult("Layout", "cross"),
  buildResult("Curve", "warning"),
  { ...buildResult("Score", "info"), do: "close" },
];

test("the digit editor returns to its submenu and all four results open after it", () => {
  const file = buildMenu(RAPID_FIRE, {
    menu: "Extras",
    items: [
      { number: "Count", id: "count", minimum: 0, maximum: 30000, default: 1500 },
      { menu: "Results", items: [...RESULTS] },
    ],
  });
  const extras = [DOWN, CROSS];
  const digitEdit = [CROSS, UP, CROSS];
  const results = [DOWN, CROSS];
  const steps = [
    ...extras,
    ...digitEdit,
    ...results,
    CROSS,
    CROSS,
    DOWN,
    CROSS,
    CIRCLE,
    DOWN,
    CROSS,
    CIRCLE,
    DOWN,
    CROSS,
    CROSS,
  ];
  const frames = playSteps(boot(generatePreview(file)), steps);
  assert.equal(
    findFirstDifference(playSteps(boot(generateUnoptimized(file)), steps), frames),
    null,
  );
  assert.notDeepEqual(
    readFrame(frames, extras.length),
    readFrame(frames, extras.length + digitEdit.length),
  );
  const firstResult = extras.length + digitEdit.length + results.length;
  assert.deepEqual(readFrame(frames, firstResult), readFrame(frames, firstResult + 2));
  assert.equal(
    new Set([1, 4, 7, 10].map((offset) => readFrame(frames, firstResult + offset).join(""))).size,
    4,
  );
});
