import { z } from "zod";
import { joinQuoted } from "../words/quoted-list.ts";
import { MAXIMUM_STEPS } from "../menu/limits.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { commonShape } from "../menu/schema/item/common.ts";

const STEP_DOS = ["back", "close", "reset"];

const MINIMUM_STEPS = 2;

const PAGES_MESSAGE = markOwner(
  `steps needs from ${MINIMUM_STEPS} to ${MAXIMUM_STEPS} "pages", each { "title", "body" }`,
);

const stepPageSchema = buildStrictObject({
  title: requireText(),
  body: requireText(),
});

export const stepsSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  steps: requireText(),
  title: allowText(),
  pages: z
    .array(stepPageSchema, { error: PAGES_MESSAGE })
    .min(MINIMUM_STEPS, { error: PAGES_MESSAGE })
    .max(MAXIMUM_STEPS, { error: PAGES_MESSAGE }),
  do: z
    .string({ error: markOwner(`"do" is ${joinQuoted(STEP_DOS)} or the id of an action`) })
    .optional(),
});
