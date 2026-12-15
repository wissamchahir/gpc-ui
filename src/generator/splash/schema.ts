import { z } from "zod";
import { DRAW_IN_EDITOR } from "../menu/screens/draw-in-editor.ts";
import { MAXIMUM_SPLASH_SECONDS, MINIMUM_SPLASH_SECONDS } from "../menu/limits.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText } from "../menu/schema/require/text.ts";
import { PICTURE_ROWS_MESSAGE } from "../picture/pixels.ts";
import { rejectThreshold } from "../menu/schema/item/reject-threshold.ts";
import { chooseTextSize } from "../menu/schema/text-size.ts";

export const DEFAULT_SPLASH_SECONDS = 1.5;

const SECONDS_MESSAGE = `use a number of seconds from ${MINIMUM_SPLASH_SECONDS} to ${MAXIMUM_SPLASH_SECONDS}`;

const SPLASH_MESSAGE = 'use an object like { "text": "My script", "seconds": 2 }';

export const splashSchema = buildStrictObject(
  {
    pixels: z
      .array(z.string(), {
        error: (issue) =>
          typeof issue.input === "string"
            ? `"${issue.input}" is a file name; ${DRAW_IN_EDITOR}`
            : PICTURE_ROWS_MESSAGE,
      })
      .optional(),
    text: allowText(),
    seconds: z
      .number({ error: SECONDS_MESSAGE })
      .min(MINIMUM_SPLASH_SECONDS, { error: SECONDS_MESSAGE })
      .max(MAXIMUM_SPLASH_SECONDS, { error: SECONDS_MESSAGE })
      .default(DEFAULT_SPLASH_SECONDS),
    invert: requireFlag().default(false),
    font: chooseTextSize("the font of the text").optional(),
    threshold: rejectThreshold(),
  },
  SPLASH_MESSAGE,
);
