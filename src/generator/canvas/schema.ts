import { z } from "zod";
import { TEXT_SIZES } from "../menu/model.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { requireText } from "../menu/schema/require/text.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { BUTTONS } from "../options/catalog.ts";
import { requirePicture } from "../picture/pixels.ts";
import type { Value } from "./value.ts";

const distance = z.number({ error: "Use a number of pixels." });
const position = { x: distance.default(0), y: distance.default(0) };
const filled = requireFlag().default(false);
const lettering = {
  font: chooseFrom(TEXT_SIZES).default("small"),
  invert: requireFlag().default(false),
};
const value = { kind: z.literal("value"), ...position, ...lettering };
export const LEVEL_INPUTS = [...BUTTONS, "LX", "LY", "RX", "RY"] as const;
const level = {
  kind: z.literal("level"),
  ...position,
  input: chooseFrom(LEVEL_INPUTS),
};

export const partSchema = z.discriminatedUnion(
  "kind",
  [
    buildStrictObject({
      kind: z.literal("text"),
      ...position,
      text: requireText(),
      ...lettering,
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
    z.discriminatedUnion(
      "source",
      [
        buildStrictObject({ ...value, source: z.literal("script") }),
        buildStrictObject({ ...value, source: z.literal("profile") }),
        buildStrictObject({ ...value, source: z.literal("setting"), setting: requireSettingId() }),
      ],
      { error: "Choose the script name, profile name or a setting." },
    ),
    z.discriminatedUnion(
      "show",
      [
        buildStrictObject({ ...level, show: z.literal("number").default("number"), ...lettering }),
        buildStrictObject({ ...level, show: z.literal("bar"), width: distance, height: distance }),
      ],
      { error: "Choose a number or a bar." },
    ),
  ],
  { error: "Choose a canvas part." },
);

export type PartInput = z.output<typeof partSchema>;
export type LevelPart = Extract<PartInput, { kind: "level" }>;
export type ValuePart = Extract<PartInput, { kind: "value" }>;
export type Part = Exclude<PartInput, ValuePart> | (ValuePart & { value: Value });
