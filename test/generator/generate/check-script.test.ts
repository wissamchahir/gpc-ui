import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { checkScript } from "../../../src/generator/generate/check-script.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import { joinUserCode } from "../../../src/generator/generate/user-code.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";

const file: Readonly<MenuFile> = {
  name: "Errors",
  status: false,
  save: false,
  menu: { title: "MENU", items: [{ switch: "Aim", id: "aim" }] },
};

test("a drawing call given a position off the screen blames the look", () => {
  assert.throws(
    () =>
      checkScript(
        readResolvedMenu(file),
        joinUserCode("main { rect_oled(-3, 0, 10, 10, TRUE, 1); }", null),
      ),
    /this look gives a size or position the Zen cannot draw/,
  );
});

test("any other compiler error in the stripped script is reported as an internal stripping error", () => {
  assert.throws(
    () =>
      checkScript(
        readResolvedMenu(file),
        joinUserCode("int cursor;\nmain { cursor + 1 == 2; }", null),
      ),
    (error: Error) => {
      assert.match(error.message, /^Internal stripping error: .*line 2: Expression has no effect/);
      assert.doesNotMatch(error.message, /look gives/);
      return true;
    },
  );
});

test("the first added code line is reported as line one after trimming", () => {
  const given = { ...file, code: "\n\nint added = missing;\n" };
  assert.throws(() => generatePreview(given), {
    message: /^your code, line 1: 'missing' is not defined/m,
  });
});
