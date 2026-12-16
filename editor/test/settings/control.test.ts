import assert from "node:assert/strict";
import { test } from "node:test";
import type { Property } from "../../src/catalog/property.ts";
import { chooseControl } from "../../src/settings/control.ts";

const NUMBER = {
  kind: "number",
  isInteger: true,
  minimum: undefined,
  maximum: undefined,
  defaultValue: undefined,
} satisfies Property;

test("a number bounded by its item becomes a slider", () => {
  assert.deepEqual(chooseControl("default", NUMBER, { minimum: 0, maximum: 100 }), {
    kind: "slider",
    minimum: 0,
    maximum: 100,
    step: 1,
  });
});

test("an unbounded number becomes a number field", () => {
  assert.equal(chooseControl("count", NUMBER, {}).kind, "number");
});

const createChoice = (options: readonly string[]) =>
  ({
    kind: "choice",
    options,
    canHoldStructure: false,
    defaultValue: undefined,
  }) satisfies Property;

test("a short choice becomes toggles", () => {
  assert.equal(chooseControl("align", createChoice(["left", "center"]), {}).kind, "toggles");
});

test("a long choice becomes a select", () => {
  const options = ["one", "two", "three", "four", "five"];
  assert.equal(chooseControl("look", createChoice(options), {}).kind, "select");
});

test("the open option offers the trigger buttons", () => {
  const control = chooseControl("open", { kind: "text", defaultValue: undefined }, {});
  assert.deepEqual(
    control.kind === "toggles" ? control.options.map((option) => option.value) : [],
    ["L2", "R2", "L1", "R1"],
  );
});
