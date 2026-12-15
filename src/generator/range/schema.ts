import { z } from "zod";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireDecimals } from "../menu/schema/item/decimals.ts";
import { requireStoredNumber } from "../menu/schema/item/stored-number.ts";

const DEFAULT_MESSAGE = markOwner('"default" is [low, high], like [80, 120]');

export const rangeSchema = buildStrictObject({
  ...commonShape,
  range: requireText(),
  id: requireSettingId(),
  minimum: requireStoredNumber("minimum"),
  maximum: requireStoredNumber("maximum"),
  default: z
    .tuple([requireStoredNumber("default low"), requireStoredNumber("default high")], {
      error: DEFAULT_MESSAGE,
    })
    .optional(),
  gap: requireStoredNumber("gap").optional(),
  step: requireStoredNumber("step").optional(),
  unit: allowText(),
  decimals: requireDecimals(),
});
