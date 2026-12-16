import { z } from "zod";
import { describeTooLong } from "../menu/measure/text.ts";
import { MAXIMUM_PROFILES, MINIMUM_PROFILES, PROFILE_NAME_CHARACTERS } from "../menu/limits.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { requireFilledText } from "../menu/schema/require/filled-text.ts";
import { chooseThen } from "../menu/schema/then.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";

const NAME_PATTERN = /^[A-Za-z0-9 -]+$/;

const NEEDS_NAME = "Add a name.";

const describeNameLength = (issue: { input?: unknown }) =>
  describeTooLong(String(issue.input), PROFILE_NAME_CHARACTERS);

const profileName = requireFilledText(NEEDS_NAME)
  .max(PROFILE_NAME_CHARACTERS, { error: describeNameLength })
  .regex(NAME_PATTERN, {
    error: (issue) =>
      `"${String(issue.input)}" has a character the name entry can't type. Use letters, digits, spaces and -.`,
  });

const PROFILES_MESSAGE = `Use a whole number of profiles from ${MINIMUM_PROFILES} to ${MAXIMUM_PROFILES}.`;

export const profileSettingsSchema = buildStrictObject(
  {
    count: requireWholeNumber(MINIMUM_PROFILES, MAXIMUM_PROFILES, PROFILES_MESSAGE),
    names: z.array(profileName, { error: "Add a name for each profile." }).optional(),
    rename: requireFlag().optional(),
    after: chooseThen().optional(),
    afterCopy: chooseThen().optional(),
    afterRename: chooseThen().optional(),
    popup: requireFlag().optional(),
  },
  PROFILES_MESSAGE,
);
