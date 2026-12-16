import { z } from "zod";
import { chooseFrom, suggestChoice } from "../menu/schema/choose.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText } from "../menu/schema/require/text.ts";

const DIVIDERS = ["line", "none"] as const;

const WAKE_TRIGGERS = ["menu", "button"] as const;

const SHOW_MESSAGE = "Pick the settings to show.";

const SLEEP_AFTER_MESSAGE = "Use a number of seconds, or 0 to stay on.";

const STATUS_MESSAGE = "Turn it on or off, or choose what it shows.";

const statusOptionsSchema = buildStrictObject(
  {
    dashboard: z.string({ error: "Pick a dashboard in the menu." }).optional(),
    show: z.array(z.string({ error: SHOW_MESSAGE }), { error: SHOW_MESSAGE }).optional(),
    sleepAfter: z
      .number({ error: SLEEP_AFTER_MESSAGE })
      .min(0, { error: SLEEP_AFTER_MESSAGE })
      .optional(),
    hint: allowText(),
    layout: chooseFrom(["rows", "big"]).optional(),
    title: chooseFrom(["name", "profile"]).optional(),
    values: chooseFrom(["plain", "boxed"]).optional(),
    divider: suggestChoice(DIVIDERS).optional(),
    wakeOn: suggestChoice(WAKE_TRIGGERS).optional(),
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
