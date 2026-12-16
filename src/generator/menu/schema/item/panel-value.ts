import { z } from "zod";
import { MAXIMUM_DIGITS, MINIMUM_DIGITS } from "../../limits.ts";
import { requireFlag } from "../flag.ts";
import { buildStrictObject } from "../strict-object.ts";
import { allowText } from "../require/text.ts";
import { requireWholeNumber } from "../require/whole-number.ts";
import { requireBarRange } from "./bar.ts";
import { requireVariable } from "./variable.ts";

export const panelValueShape = {
  setting: z.string({ error: "Pick a setting in the menu." }).optional(),
  value: requireVariable().optional(),
  unit: allowText(),
  onOff: requireFlag().optional(),
  bar: requireBarRange().optional(),
  digits: requireWholeNumber(
    MINIMUM_DIGITS,
    MAXIMUM_DIGITS,
    `Use a whole number of characters from ${MINIMUM_DIGITS} to ${MAXIMUM_DIGITS}. A minus sign counts as one.`,
  ).optional(),
};

export const panelValueSchema = buildStrictObject(panelValueShape);

export type PanelValueFile = z.infer<typeof panelValueSchema>;
