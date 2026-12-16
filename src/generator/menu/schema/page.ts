import { z } from "zod";
import { getItemSchema } from "./items.ts";
import { MENU_ITEMS_MESSAGE } from "./no-items.ts";
import { rejectButtons } from "./reject/buttons.ts";
import { buildStrictObject } from "./strict-object.ts";
import { mention } from "../mention.ts";
import { requireText } from "./require/text.ts";

const PAGE_MESSAGE = `Give the page a ${mention("title")} and ${mention("items")}.`;

export const pageSchema = buildStrictObject(
  {
    title: requireText(),
    buttons: rejectButtons(),
  },
  PAGE_MESSAGE,
).extend({
  get items(): z.ZodArray<ReturnType<typeof getItemSchema>> {
    return z.array(getItemSchema(), { error: MENU_ITEMS_MESSAGE });
  },
});

export type Page = z.infer<typeof pageSchema>;
