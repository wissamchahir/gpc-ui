import { buildStrictObject } from "../../menu/schema/strict-object.ts";
import { requireText } from "../../menu/schema/require/text.ts";
import { commonShape } from "../../menu/schema/item/common.ts";

export const profileSchema = buildStrictObject({
  ...commonShape,
  profile: requireText(),
});
