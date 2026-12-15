import { requireFlag } from "../menu/schema/flag.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { requirePicture } from "./pixels.ts";
import { rejectThreshold } from "../menu/schema/item/reject-threshold.ts";

export const pictureSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  picture: requireText(),
  pixels: requirePicture(),
  title: allowText(),
  full: requireFlag(
    markOwner('"full" must be true (the whole screen, no title) or false'),
  ).optional(),
  invert: requireFlag().optional(),
  threshold: rejectThreshold(),
});
