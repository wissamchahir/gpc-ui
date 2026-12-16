import { z } from "zod";
import {
  MAXIMUM_ROLL_MILLISECONDS,
  MAXIMUM_TEXT_COLUMNS,
  MAXIMUM_TEXT_COLUMNS_GAP,
  MINIMUM_ROLL_MILLISECONDS,
  MINIMUM_TEXT_COLUMNS,
} from "../menu/limits.ts";
import { ALIGNS } from "../menu/schema/align.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";
import { rejectKeysWhen } from "../menu/schema/reject/keys.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requirePicture } from "../picture/pixels.ts";
import { rejectThreshold } from "../menu/schema/item/reject-threshold.ts";

const GAP_MESSAGE = `Use a whole number of pixels from 0 to ${MAXIMUM_TEXT_COLUMNS_GAP}.`;

const ROLL_MESSAGE = `Choose on or off, or use a number of milliseconds from ${MINIMUM_ROLL_MILLISECONDS} to ${MAXIMUM_ROLL_MILLISECONDS}.`;

const rollSchema = z.union(
  [
    z.boolean(),
    requireWholeNumber(MINIMUM_ROLL_MILLISECONDS, MAXIMUM_ROLL_MILLISECONDS, ROLL_MESSAGE),
  ],
  { error: ROLL_MESSAGE },
);

const textShape = {
  ...commonShape,
  id: requireScreenId().optional(),
  text: requireText(),
  title: allowText(),
  body: requireText(),
  align: chooseFrom(ALIGNS).optional(),
  roll: rollSchema.optional(),
  look: chooseFrom(["plain", "result"]).optional(),
  do: allowText(),
  button: allowText(),
  columns: requireWholeNumber(MINIMUM_TEXT_COLUMNS, MAXIMUM_TEXT_COLUMNS).optional(),
  gap: requireWholeNumber(0, MAXIMUM_TEXT_COLUMNS_GAP, GAP_MESSAGE).optional(),
  pixels: requirePicture().optional(),
  invert: requireFlag().optional(),
  threshold: rejectThreshold(),
};

const TEXT_KEYS: readonly string[] = Object.keys(textShape);

const PLAIN_ONLY_KEYS: readonly string[] = ["invert"];

export const textSchema = buildStrictObject(textShape).superRefine(
  rejectKeysWhen(
    (item) => item.look === "result",
    PLAIN_ONLY_KEYS,
    TEXT_KEYS.filter((key) => !PLAIN_ONLY_KEYS.includes(key)),
  ),
);
