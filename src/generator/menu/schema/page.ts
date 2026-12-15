import { z } from "zod";
import { itemSchema } from "./items.ts";
import { MENU_ITEMS_MESSAGE } from "./no-items.ts";
import { markOwner } from "./owner-problem.ts";
import { rejectButtons } from "./reject/buttons.ts";
import { buildStrictObject } from "./strict-object.ts";
import { requireText } from "./require/text.ts";

const PAGE_MESSAGE = 'each page is an object with a "title" and "items"';

export const pageSchema = buildStrictObject(
  {
    title: requireText(),
    buttons: rejectButtons(),
  },
  PAGE_MESSAGE,
).extend({
  get items(): z.ZodArray<typeof itemSchema> {
    return z.array(itemSchema, { error: markOwner(MENU_ITEMS_MESSAGE) });
  },
});

export type Page = z.infer<typeof pageSchema>;
