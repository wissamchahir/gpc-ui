import { z } from "zod";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireDecimals } from "../menu/schema/item/decimals.ts";
import { requireStoredNumber } from "../menu/schema/item/stored-number.ts";

const DEFAULT_MESSAGE = "Use two numbers, the lowest first.";

export const rangeSchema = buildStrictObject({
  ...commonShape,
  range: requireText(),
  id: requireSettingId(),
  minimum: requireStoredNumber(),
  maximum: requireStoredNumber(),
  default: z
    .tuple([requireStoredNumber(), requireStoredNumber()], {
      error: DEFAULT_MESSAGE,
    })
    .optional(),
  gap: requireStoredNumber().optional(),
  step: requireStoredNumber().optional(),
  unit: allowText(),
  decimals: requireDecimals(),
});
