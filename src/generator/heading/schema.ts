import { z } from "zod";
import { requireFlag } from "../menu/schema/flag.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { getItemSchema } from "../menu/schema/items.ts";

const ITEMS_MESSAGE = markOwner(
  '"items" under a header is the list of rows it groups, like [{ "switch": "Aim", "id": "aim" }]',
);

export const headerSchema = buildStrictObject({
  ...commonShape,
  header: requireText(),
  fold: requireFlag(
    markOwner('"fold" must be true (folded at the start) or false (open at the start)'),
  ).optional(),
}).extend({
  get items(): z.ZodOptional<z.ZodArray<ReturnType<typeof getItemSchema>>> {
    return z
      .array(getItemSchema(), { error: ITEMS_MESSAGE })
      .min(1, { error: ITEMS_MESSAGE })
      .optional();
  },
});
