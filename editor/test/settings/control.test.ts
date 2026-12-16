import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseControl } from "../../src/settings/control.ts";

const NUMBER = {
  kind: "number",
  isInteger: true,
  minimum: undefined,
  maximum: undefined,
  defaultValue: undefined,
} as const;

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

test("a short choice becomes toggles and a long one a select", () => {
  const choice = (options: readonly string[]) =>
    ({ kind: "choice", options, canHoldStructure: false, defaultValue: undefined }) as const;
  assert.equal(chooseControl("align", choice(["left", "center"]), {}).kind, "toggles");
  assert.equal(
    chooseControl("look", choice(["one", "two", "three", "four", "five"]), {}).kind,
    "select",
  );
});

test("the open option offers the trigger buttons", () => {
  const control = chooseControl("open", { kind: "text", defaultValue: undefined }, {});
  assert.deepEqual(
    control.kind === "toggles" ? control.options.map((option) => option.value) : [],
    ["L2", "R2", "L1", "R1"],
  );
});
