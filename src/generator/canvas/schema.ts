import { z } from "zod";
import { TEXT_SIZES } from "../menu/model.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { NEEDS_TEXT, requireText } from "../menu/schema/require/text.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { requirePicture } from "../picture/pixels.ts";

const distance = z.number({ error: "Use a number of pixels." });
const position = { x: distance.default(0), y: distance.default(0) };
const filled = requireFlag().default(false);

export const partSchema = z.discriminatedUnion(
  "kind",
  [
    buildStrictObject({
      kind: z.literal("text"),
      ...position,
      text: requireText().min(1, { error: NEEDS_TEXT }),
      font: chooseFrom(TEXT_SIZES).default("small"),
      invert: requireFlag().default(false),
    }),
    buildStrictObject({ kind: z.literal("picture"), ...position, pixels: requirePicture() }),
    buildStrictObject({
      kind: z.literal("box"),
      ...position,
      width: distance,
      height: distance,
      filled,
    }),
    buildStrictObject({ kind: z.literal("line"), ...position, toX: distance, toY: distance }),
    buildStrictObject({ kind: z.literal("circle"), ...position, radius: distance, filled }),
  ],
  { error: "Choose a canvas part." },
);

export type Part = z.output<typeof partSchema>;
