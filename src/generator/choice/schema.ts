import { z } from "zod";
import { RADIO_MARKS } from "../options/catalog.ts";
import { chooseAtKey } from "../menu/schema/choose.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";

export const CHOICE_OPTIONS_MESSAGE = 'a choice needs at least two "options"';

export const choiceSchema = buildStrictObject({
  ...commonShape,
  choice: requireText(),
  id: requireSettingId(),
  options: z.array(requireText(), {
    error: markOwner(CHOICE_OPTIONS_MESSAGE),
  }),
  default: allowText(),
  pick: chooseAtKey("pick", ["list", "cycle"]).optional(),
  title: allowText(),
  look: chooseAtKey("look", ["plain", "segments", "radio"]).optional(),
  mark: chooseAtKey("mark", RADIO_MARKS).optional(),
});
