import { z } from "zod";
import { pageSchema } from "../page.ts";
import { getItemSchema } from "../items.ts";
import { screenOptionsShape } from "./options.ts";
import { rejectKeysWhen } from "../reject/keys.ts";
import { mention } from "../../mention.ts";
import { MENU_ITEMS_MESSAGE } from "../no-items.ts";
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

const NEEDS_ITEMS_MESSAGE = `Add ${mention("items")} for the main menu, or ${mention("pages")} to make it tabs.`;
const NEEDS_PAGES_MESSAGE = "Add at least one page.";

export const menuScreenSchema = buildStrictObject(
  {
    ...screenOptionsShape,
    title: allowText(),
  },
  NEEDS_ITEMS_MESSAGE,
)
  .extend({
    get items(): z.ZodOptional<z.ZodArray<ReturnType<typeof getItemSchema>>> {
      return z.array(getItemSchema(), { error: MENU_ITEMS_MESSAGE }).optional();
    },
    get pages(): z.ZodOptional<z.ZodArray<typeof pageSchema>> {
      return z.array(pageSchema, { error: NEEDS_PAGES_MESSAGE }).optional();
    },
  })
  .refine((screen) => screen.items !== undefined || screen.pages !== undefined, {
    error: NEEDS_ITEMS_MESSAGE,
  })
  .refine((screen) => screen.items === undefined || screen.pages === undefined, {
    error: `Use ${mention("items")} or ${mention("pages")}, not both.`,
  })
  .refine((screen) => !(screen.grid === true && screen.pages !== undefined), {
    error: `A grid is a single screen of icons. Use ${mention("items")}, not ${mention("pages")}.`,
  })
  .superRefine(rejectKeysWhen((screen) => screen.pages !== undefined, ITEMS_ONLY_KEYS, TABS_KEYS));
