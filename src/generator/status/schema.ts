import { z } from "zod";
import { suggestAlternatives } from "../menu/schema/suggest-key.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText } from "../menu/schema/require/text.ts";

const DIVIDERS = ["line", "none"] as const;

const WAKE_TRIGGERS = ["menu", "button"] as const;

const SHOW_IDS_MESSAGE = markOwner('"show" lists ids, like ["rapid_fire"]');

const SLEEP_AFTER_MESSAGE = "use a number of seconds, or 0 to stay on";

const STATUS_MESSAGE = 'use true, false, or an object like { "show": ["rapid_fire"] }';

const statusOptionsSchema = buildStrictObject(
  {
    dashboard: z
      .string({
        error: 'use the "id" of a dashboard in the menu, like "dashboard": "stats"',
      })
      .optional(),
    show: z.array(z.string({ error: SHOW_IDS_MESSAGE }), { error: SHOW_IDS_MESSAGE }).optional(),
    sleepAfter: z
      .number({ error: SLEEP_AFTER_MESSAGE })
      .min(0, { error: SLEEP_AFTER_MESSAGE })
      .optional(),
    hint: allowText(),
    layout: chooseFrom(["rows", "big"]).optional(),
    title: chooseFrom(["name", "profile"]).optional(),
    values: chooseFrom(["plain", "boxed"]).optional(),
    divider: z
      .enum(DIVIDERS, {
        error: (issue) =>
          `the line under the title: ${suggestAlternatives(String(issue.input), DIVIDERS)}`,
      })
      .optional(),
    wakeOn: z
      .enum(WAKE_TRIGGERS, {
        error: (issue) =>
          `what wakes the dark screen: ${suggestAlternatives(String(issue.input), WAKE_TRIGGERS)}`,
      })
      .optional(),
  },
  STATUS_MESSAGE,
);

export const statusSchema = z.union(
  [
    z.literal(false),
    z.literal(true).transform(() => statusOptionsSchema.parse({})),
    statusOptionsSchema,
  ],
  { error: STATUS_MESSAGE },
);
