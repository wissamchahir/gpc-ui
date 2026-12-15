import assert from "node:assert/strict";
import { test } from "node:test";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import { captureLastStep, checkFrames, findFirstDifference } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const CODE = "int my_load = 40;\nmain {\n  if (get_ival(PS5_R2)) my_load = 90;\n}\n";

function buildFileWithItem(item: DrawingItem, code = CODE): MenuFile {
  return buildMenuFile("Progress", [item, { switch: "Rapid fire", id: "rapid" }], { code });
}

const STEPS: readonly Step[] = ["PS5_CROSS", 250, { set: "PS5_R2", value: 100 }, 250, "PS5_CIRCLE"];

test("the stripped script draws the same frames for every progress look and anchor", () => {
  for (const look of ["bar", "segments", "percent"])
    for (const anchor of ["topLeft", "center", "bottomRight"])
      checkFrames(
        buildFileWithItem({ progress: "Loading", value: "my_load", look, anchor }),
        STEPS,
      );
});

test("the progress bar follows the game value", () => {
  const item = { progress: "Loading", value: "my_load" };
  const before = captureLastStep(buildFileWithItem(item), ["PS5_CROSS", 100]);
  const after = captureLastStep(buildFileWithItem(item), [
    "PS5_CROSS",
    { set: "PS5_R2", value: 100 },
    100,
  ]);
  assert.notEqual(findFirstDifference(before, after), null);
});

test("segments fill only whole tens, and the bar shows a sliver above 0", () => {
  const captureAt = (look: string, value: number) => {
    const file = buildFileWithItem(
      { progress: "Loading", value: "my_load", look },
      `int my_load = ${value};\n`,
    );
    return captureLastStep(file, ["PS5_CROSS", 60]);
  };
  assert.equal(findFirstDifference(captureAt("segments", 0), captureAt("segments", 9)), null);
  assert.notEqual(findFirstDifference(captureAt("segments", 99), captureAt("segments", 100)), null);
  assert.notEqual(findFirstDifference(captureAt("bar", 0), captureAt("bar", 1)), null);
});

test("a wrong progress look names the choices", () => {
  assert.throws(
    () =>
      readResolvedMenu(buildFileWithItem({ progress: "Loading", value: "my_load", look: "ring" })),
    /"bar", "segments" or "percent"/,
  );
});
