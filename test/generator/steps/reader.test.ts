import assert from "node:assert/strict";
import { test } from "node:test";
import { collectOverflows } from "../../collect-overflows.ts";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { RESTYLED_STEPS, STEPS_PAGE } from "../layouts.ts";

const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_LEFT",
  "PS5_RIGHT",
  "PS5_CROSS",
  "PS5_LEFT",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_CIRCLE",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_UP",
  "PS5_CROSS",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for a steps screen", () => {
  checkFrames(STEPS_PAGE, STEPS);
});

test("the stripped script draws the same frames for a restyled steps screen", () => {
  checkFrames(RESTYLED_STEPS, STEPS);
});

test("a steps page title too long for its title bar reports its length and limit", () => {
  const title = "Aim for the head";
  const overflows = collectOverflows({
    name: "Steps",
    menu: {
      items: [
        {
          steps: "Guide",
          pages: [
            { title, body: "Hold still." },
            { title: "Shoot", body: "Press fire." },
          ],
        },
      ],
    },
  });
  assert.deepEqual(overflows, [{ key: "title", length: title.length, limit: 12 }]);
});
