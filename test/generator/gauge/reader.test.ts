import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { readMenu } from "../../../src/generator/menu/read.ts";
import { estimateBudget } from "../../../src/simulator/budget.ts";
import type { Zen } from "../../../src/simulator/index.ts";
import { boot } from "../../simulator/boot.ts";
import { open, tapButtons, captureFrame, isFrameSame } from "../zen-input.ts";
import { requireValue } from "../../require-value.ts";

type Gauge = Record<string, unknown>;

const LOOKS = ["ticks", "needle", "filled"] as const;
const LOOK_BYTE_ALLOWANCE = 1100;
const MINIMUM_EXTRA_LIT_BELOW = 20;

const buildGaugeFile = (gauge: Gauge | null, code?: string): MenuFile => ({
  name: "Gauge",
  status: false,
  save: false,
  menu: {
    title: "MENU",
    items: [...(gauge ? [gauge] : []), { switch: "Rapid fire", id: "rapid_fire" }],
  },
  ...(code ? { code } : {}),
});

const buildSpeed = (extra: Gauge = {}): Gauge => ({
  gauge: "Speed",
  id: "speed",
  minimum: 0,
  maximum: 100,
  default: 50,
  step: 10,
  unit: "%",
  ...extra,
});

const openGauge = (script: string): Zen => {
  const zen = boot(script);
  open(zen);
  tapButtons(zen, "PS5_CROSS");
  return zen;
};

const captureFrameAfter = (file: MenuFile, steps: readonly (string | number)[]) => {
  const zen = openGauge(generatePreview(file));
  for (const step of steps) {
    if (typeof step === "number") zen.run(step);
    else tapButtons(zen, step);
  }
  return captureFrame(zen);
};

const readProblemText = (gauge: Gauge) => {
  try {
    readMenu({ name: "Gauge", menu: { title: "MENU", items: [gauge] } });
    return "";
  } catch (error) {
    return String(error);
  }
};

test("gauge: each look costs at most 1100 bytes over a number row", () => {
  const numberRow = buildGaugeFile({
    number: "Speed",
    id: "speed",
    minimum: 0,
    maximum: 100,
    default: 50,
    unit: "%",
  });
  const base = requireValue(estimateBudget(generatePreview(numberRow))).bytecode;
  for (const look of LOOKS) {
    const bytes = requireValue(
      estimateBudget(generatePreview(buildGaugeFile(buildSpeed({ look })))),
    ).bytecode;
    assert.ok(bytes - base <= LOOK_BYTE_ALLOWANCE, `${look} adds ${bytes - base} bytes`);
  }
});

test("gauge: the three looks draw differently", () => {
  const captureLook = (look: string) => captureFrameAfter(buildGaugeFile(buildSpeed({ look })), []);
  const ticks = captureLook("ticks");
  const needle = captureLook("needle");
  const filled = captureLook("filled");
  for (const frame of [ticks, needle, filled]) assert.ok(frame.some(Boolean));
  assert.ok(!isFrameSame(ticks, needle));
  assert.ok(!isFrameSame(ticks, filled));
  assert.ok(!isFrameSame(needle, filled));
});

test("gauge: Left and Right step the setting, and Cross steps up and goes round", () => {
  const captureAt = (value: number) =>
    captureFrameAfter(buildGaugeFile(buildSpeed({ default: value })), []);
  assert.ok(
    isFrameSame(
      captureFrameAfter(buildGaugeFile(buildSpeed()), ["PS5_RIGHT", "PS5_RIGHT"]),
      captureAt(70),
    ),
  );
  assert.ok(
    isFrameSame(captureFrameAfter(buildGaugeFile(buildSpeed()), ["PS5_LEFT"]), captureAt(40)),
  );
  assert.ok(
    isFrameSame(
      captureFrameAfter(buildGaugeFile(buildSpeed({ default: 100 })), ["PS5_CROSS"]),
      captureAt(0),
    ),
  );
  assert.ok(
    isFrameSame(
      captureFrameAfter(buildGaugeFile(buildSpeed({ default: 100 })), ["PS5_RIGHT"]),
      captureAt(100),
    ),
  );
});

test("gauge: holding Right keeps stepping", () => {
  const repeating = {
    ...buildGaugeFile(buildSpeed({ default: 0 })),
    drawing: { controls: { repeat: true } },
  };
  const zen = openGauge(generatePreview(repeating));
  zen.press("PS5_RIGHT");
  zen.run(2000);
  zen.release("PS5_RIGHT");
  zen.run(20);
  const held = captureFrame(zen);
  const once = captureFrameAfter(buildGaugeFile(buildSpeed({ default: 0 })), ["PS5_RIGHT"]);
  assert.ok(!isFrameSame(held, once), "holding Right moved only one step");
});

test("gauge: a live gauge redraws when the variable changes", () => {
  const live = buildGaugeFile(
    { gauge: "Battery", value: "level", minimum: 0, maximum: 100, unit: "%" },
    "int level;\nint wait;\nmain { wait++; if (wait >= 20) { wait = 0; if (level < 100) level++; } }",
  );
  const early = captureFrameAfter(live, []);
  const later = captureFrameAfter(live, [25000]);
  const full = captureFrameAfter(
    buildGaugeFile(
      { gauge: "Battery", value: "level", minimum: 0, maximum: 100, unit: "%" },
      "int level = 100;",
    ),
    [],
  );
  assert.ok(!isFrameSame(early, later), "the gauge did not follow the variable");
  assert.ok(isFrameSame(later, full));
});

test("gauge: the label can go below the arc", () => {
  const above = captureFrameAfter(buildGaugeFile(buildSpeed()), []);
  const below = captureFrameAfter(buildGaugeFile(buildSpeed({ labelPosition: "below" })), []);
  const countLit = (frame: Uint8Array) => frame.slice(128 * 54).filter(Boolean).length;
  assert.ok(
    countLit(below) > countLit(above) + MINIMUM_EXTRA_LIT_BELOW,
    `${countLit(below)} against ${countLit(above)} lit at the bottom`,
  );
});

test("gauge: the lowest and highest numbers show only when asked", () => {
  const plain = captureFrameAfter(buildGaugeFile(buildSpeed()), []);
  const limits = captureFrameAfter(buildGaugeFile(buildSpeed({ showLimits: true })), []);
  assert.ok(!isFrameSame(plain, limits));
});

test("gauge: the reader names the wrong keys", () => {
  assert.match(
    readProblemText(buildSpeed({ look: "dial" })),
    /"look" can be "ticks", "needle" or "filled"/,
  );
  assert.match(readProblemText(buildSpeed({ labelPosition: "left" })), /"labelPosition" can be/);
  assert.match(
    readProblemText({ gauge: "Battery", value: "level", minimum: 0, maximum: 100, step: 5 }),
    /"step" is for a gauge the player changes/,
  );
  assert.match(
    readProblemText({ gauge: "Battery", value: "level" }),
    /a gauge needs "minimum" and "maximum"/,
  );
  assert.equal(readProblemText(buildSpeed()), "");
});

test("gauge: a full filled arc ends at the same height on both sides", () => {
  const frame = captureFrameAfter(buildGaugeFile(buildSpeed({ look: "filled", default: 100 })), []);
  const findLowestLitRow = (from: number, to: number): number | undefined => {
    for (let row = 63; row >= 0; row--)
      for (let column = from; column < to; column++) if (frame[row * 128 + column]) return row;
    return undefined;
  };
  assert.equal(findLowestLitRow(0, 50), findLowestLitRow(78, 128));
});
