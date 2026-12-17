import assert from "node:assert/strict";
import { test } from "node:test";
import { readBuildResponse } from "../../src/build/protocol.ts";

const buildResponse = (overflow: unknown) => ({
  identifier: 1,
  result: { kind: "failed", problems: [{ path: ["name"], message: "Shorten it.", overflow }] },
});

test("readBuildResponse keeps the overflow of a problem", () => {
  const response = buildResponse({ length: 20, limit: 18 });
  assert.deepEqual(readBuildResponse(response), response);
});

test("readBuildResponse refuses a malformed overflow", () => {
  for (const overflow of [null, 20, { length: "20", limit: 18 }, { length: 20 }])
    assert.equal(readBuildResponse(buildResponse(overflow)), null);
});
