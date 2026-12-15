import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { MenuError } from "../../../src/generator/menu/error.ts";

const buildInfoFile = (value: string): MenuFile => ({
  name: "Info",
  code: "int my_recoil;\n",
  menu: { title: "MENU", items: [{ info: "Recoil", value }] },
});

test("an info row set to a built-in constant is refused with a plain message", () => {
  assert.throws(
    () => generatePreview(buildInfoFile("PS5_R2")),
    (error: Error) => {
      assert.ok(error instanceof MenuError);
      assert.match(
        error.message,
        /the info row "Recoil" shows PS5_R2, a built-in constant; it needs a variable from your own code/,
      );
      return true;
    },
  );
});

test("an info row set to a variable from your code builds", () => {
  assert.doesNotThrow(() => generatePreview(buildInfoFile("my_recoil")));
});
