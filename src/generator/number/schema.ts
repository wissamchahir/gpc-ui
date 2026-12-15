import { SLIDER_LOOKS } from "../options/catalog.ts";
import { chooseAtKey } from "../menu/schema/choose.ts";
import { requireFlagAtKey } from "../menu/schema/flag.ts";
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
  minimum: requireStoredNumber("minimum"),
  maximum: requireStoredNumber("maximum"),
  default: requireStoredNumber("default").optional(),
  step: requireStoredNumber("step").optional(),
  bar: requireFlagAtKey("bar").optional(),
  unit: allowText(),
  decimals: requireDecimals(),
  edit: chooseAtKey("edit", ["digits", "buttons"]).optional(),
  look: chooseAtKey("look", [...SLIDER_LOOKS, BIG_SLIDER_LOOK]).optional(),
  limits: requireFlagAtKey("limits").optional(),
  wrap: requireFlagAtKey("wrap").optional(),
});
