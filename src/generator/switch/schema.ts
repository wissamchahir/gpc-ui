import { SWITCH_LOOKS } from "../options/catalog.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { commonShape } from "../menu/schema/item/common.ts";

export const switchSchema = buildStrictObject({
  ...commonShape,
  switch: requireText(),
  id: requireSettingId(),
  default: requireFlag().optional(),
  look: chooseFrom(SWITCH_LOOKS).optional(),
  on: allowText(),
  off: allowText(),
});
