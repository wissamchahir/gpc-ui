import { z } from "zod";
import { RADIO_MARKS } from "../options/catalog.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";

export const CHOICE_OPTIONS_MESSAGE = "Add at least two options.";

export const choiceSchema = buildStrictObject({
  ...commonShape,
  choice: requireText(),
  id: requireSettingId(),
  options: z.array(requireText(), {
    error: CHOICE_OPTIONS_MESSAGE,
  }),
  default: allowText(),
  pick: chooseFrom(["list", "cycle"]).optional(),
  title: allowText(),
  look: chooseFrom(["plain", "segments", "radio"]).optional(),
  mark: chooseFrom(RADIO_MARKS).optional(),
});
