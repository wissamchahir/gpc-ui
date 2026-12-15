import assert from "node:assert/strict";

export function requireValue<Value>(value: Value): NonNullable<Value> {
  assert.ok(value !== undefined && value !== null, "expected a value in the test");
  return value;
}
