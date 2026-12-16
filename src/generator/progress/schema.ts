import { chooseFrom } from "../menu/schema/choose.ts";
import { FULL_ANCHORS } from "../menu/schema/full-look.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { requireInteger } from "../menu/schema/require/integer.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

export const PROGRESS_LOOKS = ["bar", "segments", "percent"] as const;

export const progressSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  progress: requireText(),
  title: allowText(),
  value: requireVariable(),
  minimum: requireInteger().optional(),
  maximum: requireInteger().optional(),
  look: chooseFrom(PROGRESS_LOOKS).optional(),
  anchor: chooseFrom(FULL_ANCHORS).optional(),
});
