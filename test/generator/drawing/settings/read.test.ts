import assert from "node:assert/strict";
import { test } from "node:test";
import { generateUnoptimized } from "../../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../../src/generator/generate/menu-file.ts";
import type { Look } from "../../../../src/generator/options/catalog.ts";

const BASIC: MenuFile = {
  name: "Test",
  menu: { title: "MAIN", items: [{ switch: "Fire", id: "fire" }] },
};

test("short menu styles produce the same library as explicit drawing options", () => {
  const cases: [Record<string, unknown>, Look][] = [
    [
      { text: "medium", values: "boxed", title: false },
      { list: { fontSize: "medium" }, value: { border: 1 }, title: { shown: false } },
    ],
    [
      { look: "outline", scrollbar: "thumb" },
      { highlight: { invert: false, border: 1 }, scrollbar: { style: "thumb" } },
    ],
    [
      { look: "filled", scrollbar: "none" },
      { highlight: { invert: true, border: 0 }, scrollbar: { shown: false } },
    ],
    [
      { confirmStart: "no", dialogWrap: true, dialog: "screen" },
      { dialog: { start: "no", wrap: true, layout: "screen" } },
    ],
    [
      { holdLook: "frame", toast: "center" },
      {
        progress: { style: "frame" },
        message: { anchor: "center", style: "border" },
      },
    ],
    [{ toast: "top" }, { message: { anchor: "top" } }],
  ];
  for (const [short, drawing] of cases)
    assert.equal(
      generateUnoptimized({ ...BASIC, ...short }),
      generateUnoptimized({ ...BASIC, drawing }),
      JSON.stringify(short),
    );
});
