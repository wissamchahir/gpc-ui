import { z } from "zod";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { WHOLE_NUMBER_MESSAGE } from "../menu/schema/require/integer.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireDecimals } from "../menu/schema/item/decimals.ts";
import { requireStoredNumber } from "../menu/schema/item/stored-number.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

export const GAUGE_ENDS_MESSAGE = WHOLE_NUMBER_MESSAGE;

export const GAUGE_LOOKS = ["ticks", "needle", "filled"] as const;

export const gaugeSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  gauge: requireText(),
  title: allowText(),
  value: requireVariable().optional(),
  minimum: z.number({ error: GAUGE_ENDS_MESSAGE }),
  maximum: z.number({ error: GAUGE_ENDS_MESSAGE }),
  default: requireStoredNumber().optional(),
  step: requireStoredNumber().optional(),
  wrap: requireFlag().optional(),
  unit: allowText(),
  decimals: requireDecimals(),
  look: chooseFrom(GAUGE_LOOKS).optional(),
  labelPosition: chooseFrom(["above", "below"]).optional(),
  showLimits: requireFlag().optional(),
});
