import { z } from "zod";
import { screenOptionsShape } from "../menu/schema/screen/options.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { getItemSchema } from "../menu/schema/items.ts";
import { MENU_ITEMS_MESSAGE } from "../menu/schema/no-items.ts";

export const menuSchema = buildStrictObject({
  ...commonShape,
  ...screenOptionsShape,
  id: requireScreenId().optional(),
  menu: requireText(),
  title: allowText(),
}).extend({
  get items(): z.ZodArray<ReturnType<typeof getItemSchema>> {
    return z.array(getItemSchema(), { error: MENU_ITEMS_MESSAGE });
  },
});
