import assert from "node:assert/strict";
import { test } from "node:test";
import { listFieldKeys } from "../../../src/settings/spec/list-field-keys.ts";

test("a range lists both of its keys", () => {
  assert.deepEqual(
    listFieldKeys({
      key: "minimum",
      label: "Range",
      description: "Sets the range.",
      control: "range",
      minimumKey: "minimum",
      maximumKey: "maximum",
      placeholders: ["0", "100"],
    }),
    ["minimum", "maximum"],
  );
});

test("a table lists its columns and rows", () => {
  assert.deepEqual(
    listFieldKeys({
      key: "columns",
      label: "Table",
      description: "Sets the table.",
      control: "table",
      rowsKey: "rows",
    }),
    ["columns", "rows"],
  );
});

test("other fields list their own key", () => {
  assert.deepEqual(
    listFieldKeys({ key: "wrap", label: "Wraps", description: "Wraps.", control: "switch" }),
    ["wrap"],
  );
});
