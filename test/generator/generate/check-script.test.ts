import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { checkScript } from "../../../src/generator/generate/check-script.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import { joinUserCode } from "../../../src/generator/generate/user-code.ts";
import { MenuError } from "../../../src/generator/menu/error.ts";
import { StrippingError } from "../../../src/generator/generate/stripping-error.ts";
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
    (error: unknown) =>
      error instanceof MenuError &&
      error.problems.length === 1 &&
      /too big or too far across for the Zen to draw/.test(error.problems[0]?.message ?? ""),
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
      assert.ok(error instanceof StrippingError);
      assert.match(error.message, /line 2: Expression has no effect/);
      return true;
    },
  );
});

test("the first added code line is reported as line one after trimming", () => {
  const given = { ...file, code: "\n\nint added = missing;\n" };
  assert.throws(
    () => generatePreview(given),
    (error: unknown) => {
      assert.ok(error instanceof MenuError);
      assert.ok(
        error.problems.some(
          (problem) =>
            problem.path.join() === "code" &&
            problem.message === "Line 1 of your code: 'missing' is not defined.",
        ),
      );
      return true;
    },
  );
});
