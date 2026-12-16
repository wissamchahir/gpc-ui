import assert from "node:assert/strict";
import { test } from "node:test";
import { edit } from "./edit.ts";

const CHOICE = { choice: "Mode", id: "mode", options: ["Semi", "Burst", "Auto"], default: "Burst" };
const MULTIPLE = {
  multiple: "Mods",
  id: "mods",
  options: ["Rapid", "Drop", "Aim"],
  default: ["Rapid", "Aim"],
};

test("a choice keeps its default while it stays in the options", () => {
  assert.equal(edit("choice", CHOICE, { options: ["Burst", "Auto"] })["default"], "Burst");
});

test("a choice loses its default when the default leaves the options", () => {
  assert.equal(edit("choice", CHOICE, { options: ["Semi", "Auto"] })["default"], undefined);
});

test("a choice keeps its default when options do not change", () => {
  assert.equal(edit("choice", CHOICE, { title: "Fire mode" })["default"], "Burst");
});

test("a multiple filters its default to the options", () => {
  assert.deepEqual(edit("multiple", MULTIPLE, { options: ["Rapid", "Drop"] })["default"], [
    "Rapid",
  ]);
});

test("a multiple loses its default when no default option is left", () => {
  assert.equal(edit("multiple", MULTIPLE, { options: ["Drop", "Extra"] })["default"], undefined);
});

test("a multiple keeps its default when all of it stays", () => {
  assert.deepEqual(
    edit("multiple", MULTIPLE, { options: ["Aim", "Rapid", "Drop", "Extra"] })["default"],
    ["Rapid", "Aim"],
  );
});
