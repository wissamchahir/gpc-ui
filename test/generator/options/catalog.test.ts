import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  NOT_OFFERED,
  OPTIONS,
  PART_NAMES,
  findOption,
  buildOptionsJson,
  resolveLook,
  buildTableName,
  validateLook,
} from "../../../src/generator/options/catalog.ts";
import { requireValue } from "../../require-value.ts";

const COMMON_PROPERTIES = [
  "shown",
  "anchor",
  "x",
  "y",
  "width",
  "height",
  "invert",
  "align",
  "border",
  "padding",
  "spacing",
  "fontSize",
] as const;

const requireOption = (part: string, property: string) => requireValue(findOption(part, property));

const listValues = (part: string, property: string) => {
  const definition = findOption(part, property);
  return definition?.type === "enum" ? definition.values : undefined;
};

test("every part offers the full set of options, except the ones it could not show", () => {
  for (const part of PART_NAMES) {
    const offered = OPTIONS.filter((definition) => definition.part === part).map(
      (definition) => definition.property,
    );
    for (const property of COMMON_PROPERTIES)
      assert.equal(
        offered.includes(property),
        !(NOT_OFFERED[part] ?? []).includes(property),
        `${part}.${property}`,
      );
  }
});

test("the scrollbar and the title carry their own options", () => {
  for (const property of ["side", "style", "thickness", "hideAtEnds"])
    assert.ok(findOption("scrollbar", property), property);
  assert.deepEqual(listValues("title", "position"), ["top", "bottom", "left", "right", "hidden"]);
  assert.deepEqual(listValues("scrollbar", "style"), ["bar", "thumb", "arrows", "dots", "count"]);
});

test("no two options share a table name", () => {
  const names = OPTIONS.map(buildTableName);
  assert.equal(new Set(names).size, names.length);
});

test("the cascade is the defaults, then the menu, then the screen, then the item", () => {
  const menu = { label: { invert: true, x: 1 } };
  const screen = { label: { x: 2 } };
  const item = { label: { x: 3 } };
  const forItem = resolveLook("item", [menu, screen, item]);
  const forScreen = resolveLook("item", [menu, screen]);
  assert.equal(forItem.get(requireOption("label", "x")), 3);
  assert.equal(forScreen.get(requireOption("label", "x")), 2);
  assert.equal(forItem.get(requireOption("label", "invert")), 1);
  assert.equal(forItem.get(requireOption("label", "align")), 0);
});

test("a text part takes its parent font size unless it sets its own", () => {
  const inherited = resolveLook("screen", [{ row: { fontSize: "large" } }]);
  assert.equal(inherited.get(requireOption("label", "fontSize")), 2);
  const own = resolveLook("screen", [
    { row: { fontSize: "large" }, label: { fontSize: "medium" } },
  ]);
  assert.equal(own.get(requireOption("label", "fontSize")), 1);
});

test("an option can only be set at a level that allows it", () => {
  assert.deepEqual(validateLook({ label: { align: "center" } }, "item", "item"), []);
  assert.equal(validateLook({ label: { fontSize: "large" } }, "item", "Fire delay").length, 1);
  assert.equal(validateLook({ title: { invert: true } }, "item", "Fire delay").length, 1);
  assert.equal(validateLook({ title: { position: "middle" } }, "screen", "menu").length, 1);
  assert.equal(validateLook({ title: { nope: 1 } }, "screen", "menu").length, 1);
  assert.equal(validateLook({ nothing: { shown: true } }, "screen", "menu").length, 1);
  assert.equal(validateLook({ row: { padding: 99 } }, "screen", "menu").length, 1);
});

test("the JSON the editor reads is the current registry", () => {
  assert.equal(
    readFileSync(new URL("../../../src/generator/options/catalog.json", import.meta.url), "utf8"),
    buildOptionsJson(),
  );
});
