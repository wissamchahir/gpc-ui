import { z } from "zod";
import { formatQuotedList } from "../words/quoted-list.ts";
import {
  LINE_CHARACTERS,
  MAXIMUM_SCREEN_SAVER_SECONDS,
  MINIMUM_SCREEN_SAVER_SECONDS,
} from "../menu/limits.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";

export const SCREEN_SAVER_SHOWS = ["blank", "text", "status"] as const;

const DEFAULT_AFTER_SECONDS = 60;

const DEFAULT_SHOW = "blank";

const SCREEN_SAVER_MESSAGE = 'use an object like { "after": 60, "show": "blank" }';

const TEXT_MESSAGE = markOwner(`"text" is 1 to ${LINE_CHARACTERS} characters`);

export const screenSaverSchema = z.union(
  [
    z.literal(false),
    buildStrictObject(
      {
        after: requireWholeNumber(
          MINIMUM_SCREEN_SAVER_SECONDS,
          MAXIMUM_SCREEN_SAVER_SECONDS,
          markOwner(
            `"after" is the seconds without a press, from ${MINIMUM_SCREEN_SAVER_SECONDS} to ${MAXIMUM_SCREEN_SAVER_SECONDS}`,
          ),
        ).default(DEFAULT_AFTER_SECONDS),
        show: chooseFrom(
          SCREEN_SAVER_SHOWS,
          markOwner(`"show" is ${formatQuotedList(SCREEN_SAVER_SHOWS)}`),
        ).default(DEFAULT_SHOW),
        text: z
          .string({ error: TEXT_MESSAGE })
          .min(1, { error: TEXT_MESSAGE })
          .max(LINE_CHARACTERS, { error: TEXT_MESSAGE })
          .optional(),
      },
      SCREEN_SAVER_MESSAGE,
    ),
  ],
  { error: SCREEN_SAVER_MESSAGE },
);
