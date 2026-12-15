import { z } from "zod";
import { MAXIMUM_PROFILES, MINIMUM_PROFILES, PROFILE_NAME_CHARACTERS } from "../menu/limits.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { requireFilledText } from "../menu/schema/require/filled-text.ts";
import { chooseThen } from "../menu/schema/then.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";

const NAME_PATTERN = /^[A-Za-z0-9 -]+$/;

export const NEEDS_NAME = "needs a name";

const describeNameLength = (issue: { input?: unknown }) =>
  `"${String(issue.input)}" is ${String(issue.input).length} characters; at most ${PROFILE_NAME_CHARACTERS} fit`;

const profileName = requireFilledText(NEEDS_NAME)
  .max(PROFILE_NAME_CHARACTERS, { error: describeNameLength })
  .regex(NAME_PATTERN, {
    error: (issue) =>
      `"${String(issue.input)}" has a character the name entry can't make; use letters, digits, spaces and -`,
  });

const PROFILES_MESSAGE = `"count" must be a whole number from ${MINIMUM_PROFILES} to ${MAXIMUM_PROFILES}`;

export const profileSettingsSchema = buildStrictObject(
  {
    count: requireWholeNumber(MINIMUM_PROFILES, MAXIMUM_PROFILES, markOwner(PROFILES_MESSAGE)),
    names: z
      .array(profileName, { error: markOwner('"names" needs a name for each profile') })
      .optional(),
    rename: requireFlag(markOwner('"rename" must be true or false')).optional(),
    after: chooseThen().optional(),
    afterCopy: chooseThen().optional(),
    afterRename: chooseThen().optional(),
    popup: requireFlag(markOwner('"popup" must be true or false')).optional(),
  },
  PROFILES_MESSAGE,
);
