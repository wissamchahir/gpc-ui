import assert from "node:assert/strict";
import { test } from "node:test";
import type { Field } from "../../../src/settings/spec/field.ts";
import { SPECS } from "../../../src/settings/spec/specs.ts";

const LIMITS = {
  kind: 14,
  section: 14,
  label: 12,
  placeholder: 26,
  description: 110,
  select: 20,
};
const SEGMENT_LIMITS: Readonly<Record<number, number>> = { 2: 12, 3: 8, 4: 6 };
const BANNED_PHRASES = [
  /\ballows? you\b/i,
  /\bthis (setting|option|field)\b/i,
  /\bused to\b/i,
  /\bplease\b/i,
  /\benter\b/i,
  /!/,
  /\be\.g\./i,
  /\betc\b/i,
];
const SENTENCE_BREAK = /\. /;

const listFields = () =>
  SPECS.flatMap((spec) =>
    spec.sections.flatMap((section) =>
      section.fields.map((field) => ({ where: `${spec.key}.${field.key}`, field })),
    ),
  );

const listOptionLabels = (field: Field): readonly string[] =>
  field.control === "segmented" || field.control === "select"
    ? field.options.map((option) => option.label)
    : [];

test("kind and section titles fit their limits", () => {
  for (const spec of SPECS) {
    assert.ok(spec.label.length <= LIMITS.kind, `${spec.key} label`);
    for (const section of spec.sections)
      assert.ok(section.title.length <= LIMITS.section, `${spec.key} ${section.title}`);
  }
});

test("labels start with a capital and fit their limit", () => {
  for (const { where, field } of listFields()) {
    assert.ok(field.label.length <= LIMITS.label, where);
    assert.equal(field.label, field.label.charAt(0).toUpperCase() + field.label.slice(1), where);
  }
});

test("placeholders fit their limit", () => {
  for (const { where, field } of listFields())
    if ("placeholder" in field) assert.ok(field.placeholder.length <= LIMITS.placeholder, where);
});

test("descriptions fit their limit", () => {
  for (const { where, field } of listFields())
    assert.ok(field.description.length <= LIMITS.description, where);
});

test("descriptions are one sentence that ends with a period", () => {
  for (const { where, field } of listFields()) {
    assert.ok(field.description.endsWith("."), where);
    assert.equal(SENTENCE_BREAK.test(field.description), false, where);
  }
});

test("descriptions avoid banned phrases", () => {
  for (const { where, field } of listFields())
    for (const pattern of BANNED_PHRASES)
      assert.equal(pattern.test(field.description), false, `${where} ${pattern}`);
});

test("segmented options fit their limit by count", () => {
  for (const { where, field } of listFields()) {
    if (field.control !== "segmented") continue;
    const limit = SEGMENT_LIMITS[field.options.length];
    assert.notEqual(limit, undefined, `${where} has ${field.options.length} options`);
    for (const label of listOptionLabels(field))
      assert.ok(label.length <= (limit ?? 0), `${where} ${label}`);
  }
});

test("select options fit their limit", () => {
  for (const { where, field } of listFields())
    if (field.control === "select")
      for (const label of listOptionLabels(field))
        assert.ok(label.length <= LIMITS.select, `${where} ${label}`);
});
