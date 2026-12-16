import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { requireInteger } from "../menu/schema/require/integer.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { buildSampling } from "./sampling.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

export const graphSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  graph: requireText(),
  value: requireVariable(),
  minimum: requireInteger(),
  maximum: requireInteger(),
  ...buildSampling("screen"),
  unit: allowText(),
  title: allowText(),
});
