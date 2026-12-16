import { dialogShape } from "../../dialog/schema.ts";
import { z } from "zod";
import {
  MAXIMUM_SAVE_ID_CHARACTERS,
  MAXIMUM_FAST_STEP,
  MINIMUM_FAST_STEP,
  DEFAULT_FAST_STEP,
  DEFAULT_CLOSE_AFTER,
  MAXIMUM_CLOSE_AFTER_SECONDS,
} from "../limits.ts";
import { CONTROLLERS } from "../model.ts";
import { chooseFrom, suggestChoice } from "./choose.ts";
import { codeSchema } from "./code.ts";
import { controlsSchema } from "./controls.ts";
import { requireFlag } from "./flag.ts";
import { requireFilledText } from "./require/filled-text.ts";
import { menuScreenSchema } from "./screen/menu.ts";
import { profileSettingsSchema } from "../../profiles/settings-schema.ts";
import { savedSchema } from "../../saved/schema.ts";
import { screenSaverSchema } from "../../screen-saver/schema.ts";
import { splashSchema } from "../../splash/schema.ts";
import { statusSchema } from "../../status/schema.ts";
import { buildStrictObject } from "./strict-object.ts";
import { styleShape } from "./style.ts";
import { chooseThen } from "./then.ts";
import { toastSchema } from "../../toast/schema.ts";
import { welcomeSchema } from "../../welcome/schema.ts";
import { wordsSchema } from "./words.ts";
import { requireWholeNumber } from "./require/whole-number.ts";
import { FLIP_REMOVED_REASON } from "./flip-removed-reason.ts";

const SPINNER_CORNERS = ["bottom-right", "bottom-left", "top-right", "top-left", "center"] as const;
const BAR_PLACES = ["bottom", "top", "center"] as const;
const HOLD_LOOKS = ["fill", "line", "frame"] as const;
const DEFAULT_CONTROLLER = "playstation";
const DEFAULT_OPEN_BUTTON = "L2";
const DEFAULT_BAR_PLACE = "bottom";
const DEFAULT_SPINNER_CORNER = "bottom-right";
const DEFAULT_BACK_AT_HOME = "close";
export const describeUnknownOpenButton = (button: string) =>
  `"${button}" isn't a button I know; try L2, R2, L1 or R1`;
const DEFAULT_FILE_NAME_MESSAGE = "give your script a name, shown on the status screen";
const FAST_STEP_MESSAGE = `use true (${DEFAULT_FAST_STEP} steps), false, or how many steps, from ${MINIMUM_FAST_STEP} to ${MAXIMUM_FAST_STEP}`;
const SAVE_ID_MESSAGE = `use a short text of 1 to ${MAXIMUM_SAVE_ID_CHARACTERS} characters, like "my-script"; keep it the same in every version of the menu`;
const CLOSE_AFTER_MESSAGE = `use a number of seconds from 0 to ${MAXIMUM_CLOSE_AFTER_SECONDS}, or 0 to never close by itself`;

export const menuFileSchema = buildStrictObject(
  {
    name: requireFilledText(DEFAULT_FILE_NAME_MESSAGE),
    saveId: requireFilledText(SAVE_ID_MESSAGE)
      .max(MAXIMUM_SAVE_ID_CHARACTERS, { error: SAVE_ID_MESSAGE })
      .optional(),
    controller: chooseFrom(CONTROLLERS).default(DEFAULT_CONTROLLER),
    open: z
      .string({
        error: (issue) => describeUnknownOpenButton(String(issue.input)),
      })
      .default(DEFAULT_OPEN_BUTTON),
    hints: requireFlag().default(false),
    rowOptions: requireFlag().default(false),
    fastStep: z
      .union(
        [z.boolean(), requireWholeNumber(MINIMUM_FAST_STEP, MAXIMUM_FAST_STEP, FAST_STEP_MESSAGE)],
        {
          error: FAST_STEP_MESSAGE,
        },
      )
      .default(true),
    ...styleShape,
    controls: controlsSchema.optional(),
    closeAfter: z
      .number({ error: CLOSE_AFTER_MESSAGE })
      .min(0, { error: CLOSE_AFTER_MESSAGE })
      .max(MAXIMUM_CLOSE_AFTER_SECONDS, { error: CLOSE_AFTER_MESSAGE })
      .default(DEFAULT_CLOSE_AFTER),
    screenSaver: screenSaverSchema.optional(),
    code: codeSchema.optional(),
    profiles: profileSettingsSchema.optional(),
    words: wordsSchema.optional(),
    status: statusSchema.optional(),
    splash: splashSchema.optional(),
    ...dialogShape,
    bar: suggestChoice(
      BAR_PLACES,
      "where the countdown, the progress bar and the spinner's message go",
    ).default(DEFAULT_BAR_PLACE),
    spinnerCorner: suggestChoice(SPINNER_CORNERS, "the corner the spinner turns in").default(
      DEFAULT_SPINNER_CORNER,
    ),
    holdLook: suggestChoice(HOLD_LOOKS, "how a hold row fills").optional(),
    toast: toastSchema.optional(),
    saved: savedSchema.optional(),
    welcome: welcomeSchema.optional(),
    openAt: z.string({ error: 'use "home", "last" or the id of a screen' }).optional(),
    rememberCursor: requireFlag().default(false),
    backAtHome: chooseFrom(["close", "stay"]).default(DEFAULT_BACK_AT_HOME),
    closeAfterSaves: requireFlag().optional(),
    pageJump: requireFlag().default(true),
    afterPick: chooseThen().optional(),
    afterDigits: chooseThen().optional(),
    flip: z
      .never({
        error: `this option was removed, ${FLIP_REMOVED_REASON}; delete "flip" from the menu file`,
      })
      .optional(),
    menu: menuScreenSchema,
  },
  "The menu file must be a JSON object.",
);

export type ParsedMenuFile = z.output<typeof menuFileSchema>;
export type BarPlace = NonNullable<ParsedMenuFile["bar"]>;
export type DialogButtons = NonNullable<ParsedMenuFile["dialogButtons"]>;
export type HoldLook = NonNullable<ParsedMenuFile["holdLook"]>;
export type SpinnerCorner = NonNullable<ParsedMenuFile["spinnerCorner"]>;
