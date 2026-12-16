import assert from "node:assert/strict";
import { test } from "node:test";
import { assignButton } from "../../../../src/settings/fields/button-map/assign-button.ts";

test("stores a button that differs from the fallback", () => {
  assert.deepEqual(assignButton({}, { role: "back", fallback: "CIRCLE", button: "CROSS" }), {
    back: "CROSS",
  });
});

test("removes the role when the button returns to the fallback", () => {
  assert.deepEqual(
    assignButton({ back: "CROSS" }, { role: "back", fallback: "CIRCLE", button: "CIRCLE" }),
    {},
  );
});

test("removes the role when the button is cleared", () => {
  assert.deepEqual(
    assignButton({ back: "CROSS", up: "L1" }, { role: "back", fallback: "CIRCLE", button: null }),
    { up: "L1" },
  );
});
