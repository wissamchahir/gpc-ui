import { chooseFrom } from "../menu/schema/choose.ts";
import { FULL_ANCHORS } from "../menu/schema/full-look.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requireVariable } from "../menu/schema/item/variable.ts";

export const SPINNER_LOOKS = ["dots", "line", "arc"] as const;

export const spinnerSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  spinner: requireText(),
  title: allowText(),
  value: requireVariable().optional(),
  look: chooseFrom(SPINNER_LOOKS).optional(),
  anchor: chooseFrom(FULL_ANCHORS).optional(),
});
