import { test } from "node:test";
import { checkFrames, playFromCurrentScreen } from "../frames.ts";
import { SPLASH_TEXT } from "../layouts.ts";

test("a text splash clears after one second", () => {
  checkFrames(SPLASH_TEXT, [50, 1000], playFromCurrentScreen);
});
