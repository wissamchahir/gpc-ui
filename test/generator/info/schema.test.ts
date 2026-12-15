import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import { FONT_SIZES, startZen } from "../frames.ts";

const LOAD_VARIABLE = "my_load";

const buildInfoFile = (
  row: DrawingItem,
  fontSize: (typeof FONT_SIZES)[number] = "medium",
  value = 42,
): MenuFile => ({
  name: "Probe",
  status: false,
  save: false,
  menu: { title: "INFO", items: [{ info: "Load", value: LOAD_VARIABLE, ...row }] },
  code: `int ${LOAD_VARIABLE} = ${value};\nmain { }`,
  drawing: { screen: { fontSize } },
});

const readLoadLabel = (file: MenuFile) => {
  const zen = startZen(file);
  return zen.display.textCalls.find((call) => call.text.startsWith("Lo"));
};

test("an info row with a range leaves the label room for only its widest value", () => {
  assert.equal(readLoadLabel(buildInfoFile({ unit: "%", minimum: 0, maximum: 100 }))?.text, "Load");
  assert.equal(readLoadLabel(buildInfoFile({ unit: "%" }))?.text, "Loa");
  assert.equal(readLoadLabel(buildInfoFile({ unit: "%", maximum: 100 }))?.text, "Loa");
});

test("the label of an info row stays put when its value changes", () => {
  for (const fontSize of FONT_SIZES) {
    const labels = [0, 7, 100].map((value) =>
      readLoadLabel(buildInfoFile({ unit: "%", minimum: 0, maximum: 100 }, fontSize, value)),
    );
    const [first] = labels;
    assert.ok(first, fontSize);
    for (const label of labels)
      assert.deepEqual([label?.text, label?.x, label?.y], [first.text, first.x, first.y]);
  }
});

test("an info row's minimum and maximum must make sense", () => {
  assert.throws(
    () => generatePreview(buildInfoFile({ minimum: 100, maximum: 0 })),
    /"minimum" 100 must be below "maximum" 0/,
  );
  assert.throws(
    () => generatePreview(buildInfoFile({ minimum: 1.5 })),
    /"minimum" must be a whole number/,
  );
  assert.throws(
    () => generatePreview(buildInfoFile({ bar: [0, 100], maximum: 50 })),
    /a bar takes its range from "bar"/,
  );
  assert.throws(
    () => generatePreview(buildInfoFile({ onOff: true, minimum: 0 })),
    /ON and OFF have no "minimum"/,
  );
});
