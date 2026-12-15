import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";

export const profilesSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  profiles: requireText(),
  title: allowText(),
  edit: allowText(),
});
