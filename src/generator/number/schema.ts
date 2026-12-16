import { SLIDER_LOOKS } from "../options/catalog.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireDecimals } from "../menu/schema/item/decimals.ts";
import { requireStoredNumber } from "../menu/schema/item/stored-number.ts";

export const BIG_SLIDER_LOOK = "big";

export const numberSchema = buildStrictObject({
  ...commonShape,
  number: requireText(),
  id: requireSettingId(),
  minimum: requireStoredNumber(),
  maximum: requireStoredNumber(),
  default: requireStoredNumber().optional(),
  step: requireStoredNumber().optional(),
  bar: requireFlag().optional(),
  unit: allowText(),
  decimals: requireDecimals(),
  edit: chooseFrom(["digits", "buttons"]).optional(),
  look: chooseFrom([...SLIDER_LOOKS, BIG_SLIDER_LOOK]).optional(),
  limits: requireFlag().optional(),
  wrap: requireFlag().optional(),
});
