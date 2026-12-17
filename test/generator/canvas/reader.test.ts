import assert from "node:assert/strict";
import { test } from "node:test";
import { readCanvas } from "../../../src/generator/canvas/reader.ts";
import { placePart } from "../../../src/generator/canvas/place.ts";

const PATH = ["splash", "parts"];

test("missing parts start an empty canvas", () => {
  assert.deepEqual(readCanvas(undefined, PATH), { parts: [], notes: [] });
});

test("a broken list leaves a note on the canvas", () => {
  const { parts, notes } = readCanvas(null, PATH);
  assert.deepEqual(parts, []);
  assert.deepEqual(
    notes.map((note) => note.path),
    [PATH],
  );
});

test("a broken part leaves the following parts in order with their original paths", () => {
  const given = [
    { kind: "text", text: "Hello" },
    { kind: "picture", pixels: ["#.", "X."] },
    { kind: "line", x: -1, y: 10, toX: 20, toY: 15 },
    { kind: "box", width: "2", height: 12 },
    { kind: "unknown" },
    { kind: "circle", x: 25, y: 25, radius: 2 },
  ];
  const { parts, notes } = readCanvas(given, PATH);
  assert.deepEqual(parts, [
    { kind: "text", text: "Hello", font: "small", invert: false, x: 0, y: 0 },
    { kind: "line", x: 0, y: 10, toX: 20, toY: 15 },
    { kind: "circle", x: 25, y: 25, radius: 2, filled: false },
  ]);
  assert.deepEqual(
    notes.map((note) => note.path),
    [
      [...PATH, 1, "pixels", 1],
      [...PATH, 2, "x"],
      [...PATH, 3, "width"],
      [...PATH, 4, "kind"],
    ],
  );
});

test("the reader applies the same placement and notes as the editor", () => {
  const given = {
    kind: "text",
    x: 120,
    y: 99,
    text: 'A"\\✨BCDEFGHI',
    font: "large",
    invert: true,
  } as const;
  const { part, notes } = placePart(given);
  assert.equal(part.kind, "text");
  assert.equal(part.text, "A???BCDE");
  assert.deepEqual(readCanvas([given], PATH), {
    parts: [part],
    notes: notes.map((note) => ({ ...note, path: [...PATH, 0, ...note.path] })),
  });
});

test("an unknown font leaves a note on the font field", () => {
  for (const font of ["constructor", "toString", "tiny"]) {
    const { parts, notes } = readCanvas([{ kind: "text", text: "A", font }], PATH);
    assert.deepEqual(parts, []);
    assert.deepEqual(
      notes.map((note) => note.path),
      [[...PATH, 0, "font"]],
    );
  }
});

test("fields from another part kind are reported by name", () => {
  const { notes } = readCanvas([{ kind: "picture", pixels: ["#"], radius: 2, filled: true }], PATH);
  assert.deepEqual(
    notes.map((note) => note.path),
    [
      [...PATH, 0, "radius"],
      [...PATH, 0, "filled"],
    ],
  );
});
