import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import { requireValue } from "../../require-value.ts";
import { boot } from "../../simulator/boot.ts";
import { SPLASH_TEXT } from "../layouts.ts";

test("the splash keeps durations from a tenth of a second to ten seconds", () => {
  for (const [seconds, milliseconds] of [
    [0.1, 100],
    [1.235, 1235],
    [10, 10000],
  ] as const) {
    const { model } = readResolvedMenu({ ...SPLASH_TEXT, splash: { seconds } });
    assert.deepEqual(model.splash, { parts: [], milliseconds, notes: [] });
  }
});

test("out of range durations use the nearest limit and leave a note", () => {
  for (const [seconds, milliseconds] of [
    [0.09, 100],
    [10.01, 10000],
  ] as const) {
    const { model } = readResolvedMenu({ ...SPLASH_TEXT, splash: { seconds } });
    const splash = requireValue(model.splash);
    assert.equal(splash.milliseconds, milliseconds);
    assert.deepEqual(
      splash.notes.map((note) => note.path),
      [["splash", "seconds"]],
    );
  }
});

test("an unreadable duration uses the default and keeps the parts", () => {
  const splash = { seconds: "long", parts: [{ kind: "text", text: "Ready" }] };
  const file = { ...SPLASH_TEXT, splash };
  const { model } = readResolvedMenu(file);
  assert.equal(model.splash?.milliseconds, 1500);
  assert.deepEqual(
    model.splash?.notes.map((note) => note.path),
    [["splash", "seconds"]],
  );
  const zen = boot(generatePreview(file));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["Ready"]);
});
