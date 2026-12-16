import assert from "node:assert/strict";
import { test } from "node:test";
import { mention } from "gpc-ui/generator/menu/mention.ts";
import { locateProblem } from "../../src/build/problem.ts";
import { SAMPLE_FILE } from "../fixture.ts";

const NUMBER_PATH = ["menu", "items", 0, "items", 1];

test("locateProblem names the component and the field at fault", () => {
  const { place } = locateProblem(SAMPLE_FILE, {
    path: [...NUMBER_PATH, "step"],
    message: "Use a step of at least 1.",
  });
  assert.deepEqual(place, {
    kind: "component",
    path: NUMBER_PATH,
    name: "Fire delay",
    field: { key: "step", label: "Step" },
  });
});

test("locateProblem points a label problem at the name field", () => {
  const { place } = locateProblem(SAMPLE_FILE, {
    path: [...NUMBER_PATH, "number"],
    message: "Shorten it.",
  });
  assert.deepEqual(place.kind === "component" && place.field, { key: "number", label: "Name" });
});

test("locateProblem places top-level problems on the script", () => {
  const { place } = locateProblem(SAMPLE_FILE, { path: ["name"], message: "Shorten it." });
  assert.deepEqual(place.kind === "component" && place.path, []);
});

test("locateProblem writes mentioned keys as field labels", () => {
  const { message } = locateProblem(SAMPLE_FILE, {
    path: NUMBER_PATH,
    message: `Raise the ${mention("step")}.`,
  });
  assert.equal(message, "Raise the step.");
});

test("locateProblem places a problem in your code on its line", () => {
  const { place } = locateProblem(SAMPLE_FILE, {
    path: ["code", 2],
    message: "'x' is not defined.",
  });
  assert.deepEqual(place, { kind: "code", line: 3 });
});
