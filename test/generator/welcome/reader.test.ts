import assert from "node:assert/strict";
import { test } from "node:test";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { playFromCurrentScreen } from "../frames.ts";

test("a medium welcome keeps a small title and shows the default footer", () => {
  const file: MenuFile = {
    name: "Probe",
    status: { show: ["night_mode"] },
    menu: { title: "MENU", items: [{ switch: "Night mode", id: "night_mode" }] },
    welcome: { lines: ["HOLD L2", "+ OPTIONS"] },
    drawing: { welcome: { fontSize: "medium" } },
  };
  const zen = boot(generateUnoptimized(file));
  playFromCurrentScreen(zen, [100]);
  const calls = zen.display.textCalls;
  const title = calls.find((call) => call.text === "WELCOME");
  assert.ok(title);
  const line = calls.find((call) => call.text === "HOLD L2");
  assert.ok(line);
  const footer = calls.find((call) => call.text.startsWith("PRESS"));
  assert.equal(title.font, 0);
  assert.equal(line.font, 1);
  assert.ok(footer, "the footer is missing");
  assert.equal(footer.font, 0);
  assert.equal(footer.codes.length, "PRESS X TO START".length);
  assert.ok(line.y > title.y && footer.y > line.y + 16);
});
