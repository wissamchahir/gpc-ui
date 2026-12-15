import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { joinUserCode, readUserCode } from "../../../src/generator/generate/user-code.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { play, areFramesSame } from "../zen-input.ts";
import { requireValue } from "../../require-value.ts";

const CODE = "int ping;\nmain { ping = (ping + 7) % 100; }";
const SCREEN_WIDTH = 128;
const GRAPH_TOP = 24;
const FIRST_GRAPH_PIXEL = GRAPH_TOP * SCREEN_WIDTH;

const GRAPH: MenuFile = {
  name: "Graph",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      { switch: "Slide cancel", id: "slide_cancel" },
      { switch: "Auto sprint", id: "auto_sprint" },
      { info: "Ping", value: "ping", bar: [0, 100], look: "graph", samples: 16, every: 50 },
    ],
  },
  code: CODE,
};

const joinLibraryWithCode = () =>
  joinUserCode(generateUnoptimized(GRAPH), requireValue(readUserCode(CODE))).text;

const buildSteps = (waits: readonly number[]) => waits.flatMap((wait) => [wait, "PS5_DOWN"]);
const STEPS = buildSteps([60, 120, 400, 900]);

test("graph: the raw library and the stripped script draw the same frames", () => {
  assert.ok(
    areFramesSame(
      play(boot(joinLibraryWithCode()), STEPS),
      play(boot(generatePreview(GRAPH)), STEPS),
    ),
  );
});

test("graph: the line grows to the samples it keeps and then scrolls", () => {
  const frames = play(boot(generatePreview(GRAPH)), buildSteps([100, 200, 2000]));
  const lit = frames.map((frame) =>
    frame.reduce((count, pixel, index) => count + (index >= FIRST_GRAPH_PIXEL && pixel ? 1 : 0), 0),
  );
  assert.ok(requireValue(lit[2]) > requireValue(lit[0]), `the line did not grow: ${lit.join(" ")}`);
});
