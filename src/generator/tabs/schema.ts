import { z } from "zod";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { pageSchema } from "../menu/schema/page.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";

export const TABS_PAGES_MESSAGE = 'tabs need at least two "pages"';

export const tabsSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  tabs: requireText(),
}).extend({
  get pages(): z.ZodArray<typeof pageSchema> {
    return z.array(pageSchema, { error: markOwner(TABS_PAGES_MESSAGE) });
  },
});
