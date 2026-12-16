import { z } from "zod";
import { MAXIMUM_SEVERAL } from "../menu/limits.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";

export const SEVERAL_OPTIONS_MESSAGE = `Add from 2 to ${MAXIMUM_SEVERAL} options.`;

const SEVERAL_DEFAULT_MESSAGE = "List the options that start picked.";

export const severalSchema = buildStrictObject({
  ...commonShape,
  multiple: requireText(),
  id: requireSettingId(),
  options: z.array(requireText(), {
    error: SEVERAL_OPTIONS_MESSAGE,
  }),
  default: z.array(requireText(), { error: SEVERAL_DEFAULT_MESSAGE }).optional(),
  title: allowText(),
});
