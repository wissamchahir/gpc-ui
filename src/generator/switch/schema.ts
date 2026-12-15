import { SWITCH_LOOKS } from "../options/catalog.ts";
import { chooseAtKey } from "../menu/schema/choose.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { requireFlagAtKey } from "../menu/schema/flag.ts";
import { commonShape } from "../menu/schema/item/common.ts";

export const switchSchema = buildStrictObject({
  ...commonShape,
  switch: requireText(),
  id: requireSettingId(),
  default: requireFlagAtKey("default").optional(),
  look: chooseAtKey("look", SWITCH_LOOKS).optional(),
  on: allowText(),
  off: allowText(),
});
