import { z } from "zod";
import { pageSchema } from "../page.ts";
import { getItemSchema } from "../items.ts";
import { markOwner } from "../owner-problem.ts";
import { screenOptionsShape } from "./options.ts";
import { rejectKeysWhen } from "../reject/keys.ts";
import { buildStrictObject } from "../strict-object.ts";
import { allowText } from "../require/text.ts";

const TABS_KEYS: readonly string[] = ["pages", "items", "grid"];
const ITEMS_ONLY_KEYS: readonly string[] = [
  "title",
  "paged",
  "pageLabel",
  "selector",
  "carousel",
  "numbered",
  "columns",
  "gap",
  "align",
];

const NEEDS_ITEMS_MESSAGE =
  'needs "items", a list of what the main menu holds, or "pages" to make the main menu tabs';

export const menuScreenSchema = buildStrictObject(
  {
    ...screenOptionsShape,
    title: allowText(),
  },
  NEEDS_ITEMS_MESSAGE,
)
  .extend({
    get items(): z.ZodOptional<z.ZodArray<ReturnType<typeof getItemSchema>>> {
      return z.array(getItemSchema(), { error: markOwner(NEEDS_ITEMS_MESSAGE) }).optional();
    },
    get pages(): z.ZodOptional<z.ZodArray<typeof pageSchema>> {
      return z.array(pageSchema, { error: markOwner(NEEDS_ITEMS_MESSAGE) }).optional();
    },
  })
  .refine((screen) => screen.items !== undefined || screen.pages !== undefined, {
    error: NEEDS_ITEMS_MESSAGE,
  })
  .refine((screen) => screen.items === undefined || screen.pages === undefined, {
    error: 'use either "items" or "pages", not both',
  })
  .refine((screen) => !(screen.grid === true && screen.pages !== undefined), {
    error: 'a grid is a single screen of icons, so it takes "items", not "pages"',
  })
  .superRefine(rejectKeysWhen((screen) => screen.pages !== undefined, ITEMS_ONLY_KEYS, TABS_KEYS));
