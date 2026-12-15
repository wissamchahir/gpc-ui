import { z } from "zod";
import { STORED_MAXIMUM, STORED_MINIMUM } from "../menu/limits.ts";
import { chooseAtKey } from "../menu/schema/choose.ts";
import { requireFlagAtKey } from "../menu/schema/flag.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";
import { requireBarRange } from "../menu/schema/item/bar.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { buildSampling } from "../graph/sampling.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

const requireStoredWholeNumber = (key: string) =>
  requireWholeNumber(
    STORED_MINIMUM,
    STORED_MAXIMUM,
    markOwner(`"${key}" must be a whole number from ${STORED_MINIMUM} to ${STORED_MAXIMUM}`),
  );

export const infoSchema = buildStrictObject({
  ...commonShape,
  info: requireText(),
  value: requireVariable(),
  unit: allowText(),
  minimum: requireStoredWholeNumber("minimum").optional(),
  maximum: requireStoredWholeNumber("maximum").optional(),
  bar: requireBarRange().optional(),
  onOff: requireFlagAtKey("onOff").optional(),
  low: z
    .number({ error: markOwner('"low" must be a whole number') })
    .int()
    .optional(),
  high: z
    .number({ error: markOwner('"high" must be a whole number') })
    .int()
    .optional(),
  look: chooseAtKey("look", ["plain", "big", "graph"]).optional(),
  ...buildSampling("row"),
});
