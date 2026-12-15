import assert from "node:assert/strict";
import { test } from "node:test";
import { generateUnoptimized } from "../../../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../../../src/generator/generate/menu-file.ts";
import { boot } from "../../../../simulator/boot.ts";
import {
  countLit,
  FONT_SIZES,
  GLYPH_WIDTH,
  playSteps,
  readFrame,
  readPixel,
} from "../../../frames.ts";
import type { Step } from "../../../frames.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const LABEL_HEIGHT = 10;
const OUTLINE_COLUMN = 110;
const TRACK_REACH = 2;

const LOOKS: Readonly<Record<string, MenuFile["drawing"]>> = {
  filled: {},
  outline: { highlight: { invert: false, border: 1 } },
  boxed: { value: { border: 1 } },
};

const buildBarMenu = (
  fontSize: (typeof FONT_SIZES)[number],
  look: string,
  value: number,
): MenuFile => ({
  name: "Probe",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "BARS",
    items: [
      { switch: "Rapid", id: "rapid" },
      { number: "Recoil", id: "recoil", minimum: 0, maximum: 100, default: value, bar: true },
    ],
  },
  drawing: { ...LOOKS[look], screen: { fontSize } },
});

const captureFrameAfter = (file: MenuFile, steps: readonly Step[]) =>
  readFrame(playSteps(boot(generateUnoptimized(file)), steps), -1);

function findTrackProblem(quarter: Uint8Array, full: Uint8Array): string | null {
  const differing: [number, number][] = [];
  quarter.forEach((pixel, index) => {
    if (pixel !== full[index])
      differing.push([index % SCREEN_WIDTH, Math.floor(index / SCREEN_WIDTH)]);
  });
  if (!differing.length) return "a quarter bar looks the same as a full bar";
  const left = Math.min(...differing.map(([x]) => x));
  const right = Math.max(...differing.map(([x]) => x));
  const top = Math.min(...differing.map(([, y]) => y));
  const bottom = Math.max(...differing.map(([, y]) => y));
  const ink = readPixel(full, left, top);
  const readAt = (x: number, y: number) => quarter[y * SCREEN_WIDTH + x];
  const hasTrackBeside = (x: number, y: number, deltaX: number, deltaY: number) =>
    readAt(x + deltaX, y + deltaY) === ink ||
    readAt(x + TRACK_REACH * deltaX, y + TRACK_REACH * deltaY) === ink;
  for (let x = left; x <= right; x++) {
    if (!hasTrackBeside(x, top, 0, -1)) return `no track above the empty part at x ${x}`;
    if (!hasTrackBeside(x, bottom, 0, 1)) return `no track below the empty part at x ${x}`;
  }
  for (let y = top; y <= bottom; y++)
    if (!hasTrackBeside(right, y, 1, 0)) return `no track at the right end at y ${y}`;
  return null;
}

test("a bar draws its track the full width in every font and look", () => {
  for (const fontSize of FONT_SIZES) {
    for (const look of Object.keys(LOOKS)) {
      const selected = ["selected", ["PS5_DOWN"]] as const;
      const notSelected = ["not selected", []] as const;
      const cases = fontSize === "small" ? [selected, notSelected] : [selected];
      for (const [state, steps] of cases) {
        const quarter = captureFrameAfter(buildBarMenu(fontSize, look, 25), steps);
        const full = captureFrameAfter(buildBarMenu(fontSize, look, 100), steps);
        assert.equal(findTrackProblem(quarter, full), null, `${fontSize}, ${look}, ${state}`);
      }
    }
  }
});

test("an empty bar still shows its track", () => {
  const zen = boot(generateUnoptimized(buildBarMenu("small", "filled", 0)));
  const frame = readFrame(playSteps(zen, []), -1);
  const label = zen.display.textCalls.find((call) => call.text === "Recoil");
  assert.ok(label);
  const right = label.x + label.text.length * GLYPH_WIDTH;
  const lit = countLit(frame, {
    left: right,
    top: label.y,
    right: SCREEN_WIDTH,
    bottom: label.y + LABEL_HEIGHT,
  });
  assert.ok(lit > 0, "nothing is drawn after the label");
});

test("a full bar has a clear line above and below inside the outline", () => {
  for (const fontSize of FONT_SIZES) {
    const full = captureFrameAfter(buildBarMenu(fontSize, "outline", 100), ["PS5_DOWN"]);
    const column = Array.from({ length: SCREEN_HEIGHT }, (_, y) =>
      readPixel(full, OUTLINE_COLUMN, y),
    ).join("");
    assert.match(column, /10101+01010*$/, fontSize);
  }
});
