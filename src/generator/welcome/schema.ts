import { z } from "zod";
import { MAXIMUM_WELCOME_SECONDS, WELCOME_LINES } from "../menu/limits.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { chooseTextSize } from "../menu/schema/text-size.ts";

const DEFAULT_SECONDS = 0;

const DEFAULT_LOOK = "card";

const DEFAULT_FONT = "small";

const SECONDS_MESSAGE = `how long it shows before it goes by itself: 0 (wait for CROSS) to ${MAXIMUM_WELCOME_SECONDS} seconds`;

export const WELCOME_LINES_MESSAGE = `give 1 to ${WELCOME_LINES.small} lines to show between the title and the footer`;

export const welcomeSchema = buildStrictObject(
  {
    title: allowText(),
    lines: z.array(requireText(), { error: WELCOME_LINES_MESSAGE }),
    footer: allowText(),
    once: requireFlag().optional(),
    seconds: z
      .number({ error: SECONDS_MESSAGE })
      .min(0, { error: SECONDS_MESSAGE })
      .max(MAXIMUM_WELCOME_SECONDS, { error: SECONDS_MESSAGE })
      .default(DEFAULT_SECONDS),
    look: chooseFrom(
      ["card", "plain"],
      'use "card", lit bars for the title and the footer, or "plain", without them',
    ).default(DEFAULT_LOOK),
    font: chooseTextSize("the font of the lines").default(DEFAULT_FONT),
    titleFont: chooseTextSize("the font of the title, small when left out").default(DEFAULT_FONT),
  },
  WELCOME_LINES_MESSAGE,
);
