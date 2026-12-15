import { z } from "zod";
import { chooseAtKey } from "../menu/schema/choose.ts";
import { requireFlagAtKey } from "../menu/schema/flag.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireDecimals } from "../menu/schema/item/decimals.ts";
import { requireStoredNumber } from "../menu/schema/item/stored-number.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

export const GAUGE_ENDS_MESSAGE =
  'a gauge needs "minimum" and "maximum", whole numbers: the two ends of the arc';

const ENDS_MESSAGE = markOwner(GAUGE_ENDS_MESSAGE);

export const GAUGE_LOOKS = ["ticks", "needle", "filled"] as const;

export const gaugeSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  gauge: requireText(),
  title: allowText(),
  value: requireVariable().optional(),
  minimum: z.number({ error: ENDS_MESSAGE }),
  maximum: z.number({ error: ENDS_MESSAGE }),
  default: requireStoredNumber("default").optional(),
  step: requireStoredNumber("step").optional(),
  wrap: requireFlagAtKey("wrap").optional(),
  unit: allowText(),
  decimals: requireDecimals(),
  look: chooseAtKey("look", GAUGE_LOOKS).optional(),
  labelPosition: chooseAtKey("labelPosition", ["above", "below"]).optional(),
  showLimits: requireFlagAtKey("showLimits").optional(),
});
