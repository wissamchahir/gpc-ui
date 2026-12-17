import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameController, readController } from "../../../src/screen/controller/controller.ts";

const STANDARD = "standard";

test("readController names a DualSense from its Chrome id", () => {
  const id = "DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)";
  assert.deepEqual(readController({ id, mapping: STANDARD }), {
    kind: "supported",
    name: "DualSense",
  });
});

test("readController names a DualSense from its Safari id", () => {
  assert.deepEqual(readController({ id: "054c-0ce6-Wireless Controller", mapping: STANDARD }), {
    kind: "supported",
    name: "DualSense",
  });
});

test("readController names an Xbox controller", () => {
  const id = "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)";
  assert.deepEqual(readController({ id, mapping: STANDARD }), {
    kind: "supported",
    name: "Xbox controller",
  });
});

test("readController reports a missing controller", () => {
  assert.deepEqual(readController(null), { kind: "missing" });
});

test("readController rejects other brands", () => {
  const id = "Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)";
  assert.deepEqual(readController({ id, mapping: STANDARD }), { kind: "unsupported" });
});

test("readController rejects a controller without the standard layout", () => {
  const id = "DualSense Wireless Controller (Vendor: 054c Product: 0ce6)";
  assert.deepEqual(readController({ id, mapping: "" }), { kind: "unsupported" });
});

test("isSameController compares names of supported controllers", () => {
  assert.equal(
    isSameController(
      { kind: "supported", name: "DualSense" },
      { kind: "supported", name: "Xbox controller" },
    ),
    false,
  );
});
