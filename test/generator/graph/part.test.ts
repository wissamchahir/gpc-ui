import { test } from "node:test";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { GRAPH_PAGE, RESTYLED_GRAPH } from "../layouts.ts";

const WAVE: readonly Step[] = [0, 50, 100, 0].flatMap((value): Step[] => [
  { set: "PS5_R2", value },
  110,
]);

test("the stripped script draws the same frames for a graph screen", () => {
  checkFrames(GRAPH_PAGE, ["PS5_CROSS", "PS5_DOWN", "PS5_CROSS", ...WAVE, "PS5_CIRCLE"]);
});

test("the stripped script draws the same frames for a restyled graph of a setting", () => {
  checkFrames(RESTYLED_GRAPH, ["PS5_RIGHT", "PS5_DOWN", "PS5_CROSS", 2000]);
});
