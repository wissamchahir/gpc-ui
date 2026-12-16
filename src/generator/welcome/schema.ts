import { z } from "zod";
import { MAXIMUM_WELCOME_SECONDS, WELCOME_LINES } from "../menu/limits.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { suggestChoice } from "../menu/schema/choose.ts";
import { TEXT_SIZES } from "../menu/model.ts";

const DEFAULT_SECONDS = 0;

const DEFAULT_LOOK = "card";

const DEFAULT_FONT = "small";

const SECONDS_MESSAGE = `Use a number of seconds from 0 to ${MAXIMUM_WELCOME_SECONDS}, or 0 to wait for a button press.`;

export const WELCOME_LINES_MESSAGE = `Add 1 to ${WELCOME_LINES.small} lines.`;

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
    look: chooseFrom(["card", "plain"]).default(DEFAULT_LOOK),
    font: suggestChoice(TEXT_SIZES).default(DEFAULT_FONT),
    titleFont: suggestChoice(TEXT_SIZES).default(DEFAULT_FONT),
  },
  WELCOME_LINES_MESSAGE,
);
