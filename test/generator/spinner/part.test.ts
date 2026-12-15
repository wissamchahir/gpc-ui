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

test("the stripped script draws the same frames for every spinner look and anchor", () => {
  for (const look of ["dots", "line", "arc"])
    for (const anchor of ["top", "left", "bottomRight"])
      checkFrames(buildFileWithItem({ spinner: "Busy", look, anchor }), [
        ...STEPS,
        "PS5_CROSS",
        300,
      ]);
});

test("the spinner turns over time, and stops when its game value is 0", () => {
  const spinning = { spinner: "Busy" };
  const early = captureLastStep(buildFileWithItem(spinning), ["PS5_CROSS", 120]);
  const later = captureLastStep(buildFileWithItem(spinning), ["PS5_CROSS", 320]);
  assert.notEqual(findFirstDifference(early, later), null);
  const idle = buildFileWithItem({ spinner: "Busy", value: "my_idle" }, "int my_idle;\n");
  const stopped = captureLastStep(idle, ["PS5_CROSS", 120]);
  const stillStopped = captureLastStep(idle, ["PS5_CROSS", 320]);
  assert.equal(findFirstDifference(stopped, stillStopped), null);
});

test("a wrong spinner anchor names the choices", () => {
  assert.throws(
    () => readResolvedMenu(buildFileWithItem({ spinner: "Busy", anchor: "middle" })),
    /"topLeft"/,
  );
});
