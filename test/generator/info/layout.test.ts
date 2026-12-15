import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { joinUserCode, readUserCode } from "../../../src/generator/generate/user-code.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { play, areFramesSame } from "../zen-input.ts";
import { requireValue } from "../../require-value.ts";

const CODE = "int ping;\nmain { ping = (ping + 37) % 1000; }";

const BIG_READOUT: MenuFile = {
  name: "Big",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      { info: "Ping", value: "ping", look: "big" },
    ],
  },
  code: CODE,
};

const joinLibraryWithCode = () =>
  joinUserCode(generateUnoptimized(BIG_READOUT), requireValue(readUserCode(CODE))).text;

const STEPS = [10, 20, 40, 70, 90, 110].flatMap((wait, index) => [
  wait,
  index % 2 === 0 ? "PS5_DOWN" : "PS5_UP",
]);

test("big: the raw library and the stripped script draw the same frames", () => {
  assert.ok(
    areFramesSame(
      play(boot(joinLibraryWithCode()), STEPS),
      play(boot(generatePreview(BIG_READOUT)), STEPS),
    ),
  );
});
