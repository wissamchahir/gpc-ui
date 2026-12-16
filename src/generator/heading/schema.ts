import { z } from "zod";
import { requireFlag } from "../menu/schema/flag.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { MENU_ITEMS_MESSAGE } from "../menu/schema/no-items.ts";
import { requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { getItemSchema } from "../menu/schema/items.ts";

export const headerSchema = buildStrictObject({
  ...commonShape,
  header: requireText(),
  fold: requireFlag().optional(),
}).extend({
  get items(): z.ZodOptional<z.ZodArray<ReturnType<typeof getItemSchema>>> {
    return z
      .array(getItemSchema(), { error: MENU_ITEMS_MESSAGE })
      .min(1, { error: MENU_ITEMS_MESSAGE })
      .optional();
  },
});
