import assert from "node:assert/strict";
import { test } from "node:test";
import { listChoiceGroups } from "../../src/palette/choices.ts";
import { describeTarget } from "../../src/palette/target.ts";
import { SAMPLE_FILE } from "../fixture.ts";

const PARTS = ["Text", "Picture", "Box", "Line", "Circle", "Value", "Level"];

test("each canvas and its parts offer only the canvas parts", () => {
  for (const screen of ["splash", "welcome", "status", "screenSaver"]) {
    for (const path of [[screen], [screen, "parts", 0]]) {
      const groups = listChoiceGroups(SAMPLE_FILE, path);
      assert.deepEqual(
        groups.flatMap((group) => group.items.map(({ label }) => label)),
        PARTS,
      );
      assert.ok(
        groups.every((group) =>
          group.items.every(({ action }) => action.kind === "add-part" && action.screen === screen),
        ),
      );
    }
  }
});

test("the palette names the canvas when a part is selected", () => {
  assert.equal(describeTarget(SAMPLE_FILE, ["screenSaver", "parts", 0]), "Screen saver");
});

test("menu text and picture still add menu items", () => {
  const groups = listChoiceGroups(SAMPLE_FILE, ["menu"]);
  for (const value of ["text", "picture"]) {
    const choice = groups.flatMap(({ items }) => items).find((item) => item.value === value);
    assert.equal(choice?.action.kind, "add-item");
  }
});
