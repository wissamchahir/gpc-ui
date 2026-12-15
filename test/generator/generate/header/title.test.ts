import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import type { Look } from "../../../../src/generator/options/catalog.ts";
import { boot } from "../../../simulator/boot.ts";
import { open } from "../../zen-input.ts";
import { TWO_SUBMENUS } from "../../sample-menus.ts";

test("hiding the title changes the menu but leaves the list visible", () => {
  const readScreenText = (drawing: Look) => {
    const zen = boot(generatePreview({ ...TWO_SUBMENUS, drawing }));
    open(zen);
    return zen.readScreenText();
  };
  assert.ok(readScreenText({ title: { shown: true } }).includes(TWO_SUBMENUS.menu.title));
  const hidden = readScreenText({ title: { shown: false } });
  assert.ok(hidden.length > 0);
  assert.ok(!hidden.includes(TWO_SUBMENUS.menu.title));
});
