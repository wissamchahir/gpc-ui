import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { requireInteger } from "../menu/schema/require/integer.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { buildSampling } from "./sampling.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

const RANGE_MESSAGE = markOwner(
  'a graph needs "minimum" and "maximum", whole numbers with minimum below maximum: the bottom and top of the plot',
);

export const graphSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  graph: requireText(),
  value: requireVariable(),
  minimum: requireInteger(RANGE_MESSAGE),
  maximum: requireInteger(RANGE_MESSAGE),
  ...buildSampling("screen"),
  unit: allowText(),
  title: allowText(),
});
