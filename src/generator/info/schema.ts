import { STORED_MAXIMUM, STORED_MINIMUM } from "../menu/limits.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { requireInteger } from "../menu/schema/require/integer.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";
import { requireBarRange } from "../menu/schema/item/bar.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { buildSampling } from "../graph/sampling.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

const requireStoredWholeNumber = () => requireWholeNumber(STORED_MINIMUM, STORED_MAXIMUM);

export const infoSchema = buildStrictObject({
  ...commonShape,
  info: requireText(),
  value: requireVariable(),
  unit: allowText(),
  minimum: requireStoredWholeNumber().optional(),
  maximum: requireStoredWholeNumber().optional(),
  bar: requireBarRange().optional(),
  onOff: requireFlag().optional(),
  low: requireInteger().optional(),
  high: requireInteger().optional(),
  look: chooseFrom(["plain", "big", "graph"]).optional(),
  ...buildSampling("row"),
});
