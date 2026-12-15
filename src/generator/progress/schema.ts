import { chooseAtKey } from "../menu/schema/choose.ts";
import { FULL_ANCHORS } from "../menu/schema/full-look.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { requireInteger } from "../menu/schema/require/integer.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

export const PROGRESS_LOOKS = ["bar", "segments", "percent"] as const;

const RANGE_MESSAGE = markOwner(
  '"minimum" and "maximum" are whole numbers, with "minimum" below "maximum"',
);

export const progressSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  progress: requireText(),
  title: allowText(),
  value: requireVariable(),
  minimum: requireInteger(RANGE_MESSAGE).optional(),
  maximum: requireInteger(RANGE_MESSAGE).optional(),
  look: chooseAtKey("look", PROGRESS_LOOKS).optional(),
  anchor: chooseAtKey("anchor", FULL_ANCHORS).optional(),
});
