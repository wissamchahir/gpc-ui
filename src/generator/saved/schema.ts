import { z } from "zod";
import { suggestAlternatives } from "../menu/schema/suggest-key.ts";
import { formatQuotedList } from "../words/quoted-list.ts";
import { MAXIMUM_SAVED_MILLISECONDS, MINIMUM_SAVED_MILLISECONDS } from "../menu/limits.ts";
import { markUnion } from "../menu/schema/union-message.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { fullLookShape } from "../menu/schema/full-look.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText } from "../menu/schema/require/text.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";

const SAVED_SHOWS = ["toast", "screen", "none"] as const;

export type SavedShow = (typeof SAVED_SHOWS)[number];

const SAVED_THENS = ["close", "main"] as const;

export type SavedThen = (typeof SAVED_THENS)[number];

const SAVED_TRIGGERS = ["close", "profile"] as const;

const SAVED_MESSAGE = `Pick one of ${formatQuotedList(SAVED_SHOWS)}, or set the details.`;

const THEN_MESSAGE =
  'Pick "close" to close the menu, or "home" to go back to its first screen and keep it open.';

const describeTriggers = (input: unknown): string => {
  const given = Array.isArray(input) ? input : [input];
  const invalid = given.find((value) => !SAVED_TRIGGERS.some((trigger) => trigger === value));
  return `${
    given.length === 0
      ? `Pick ${formatQuotedList(SAVED_TRIGGERS, "and")}, one or both.`
      : suggestAlternatives(String(invalid), SAVED_TRIGGERS)
  } "close" always shows it.`;
};

const savedTrigger = z.enum(SAVED_TRIGGERS);

export const savedSchema = z.union(
  [
    chooseFrom(SAVED_SHOWS, SAVED_MESSAGE),
    buildStrictObject(
      {
        show: chooseFrom(SAVED_SHOWS).optional(),
        text: allowText(),
        milliseconds: requireWholeNumber(
          MINIMUM_SAVED_MILLISECONDS,
          MAXIMUM_SAVED_MILLISECONDS,
          `Use a whole number of milliseconds from ${MINIMUM_SAVED_MILLISECONDS} to ${MAXIMUM_SAVED_MILLISECONDS}.`,
        ).optional(),
        then: chooseFrom([...SAVED_THENS, "home"], THEN_MESSAGE).optional(),
        on: z
          .union(
            [
              savedTrigger,
              z.array(savedTrigger).min(1, { error: (issue) => describeTriggers(issue.input) }),
            ],
            {
              error: (issue) => markUnion(describeTriggers(issue.input)),
            },
          )
          .optional(),
        ...fullLookShape,
      },
      SAVED_MESSAGE,
    ),
  ],
  { error: SAVED_MESSAGE },
);
