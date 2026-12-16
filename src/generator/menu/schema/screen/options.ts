import type { z } from "zod";
import { MAXIMUM_GRID_COLUMNS } from "../../measure/geometry.ts";
import { MAXIMUM_GRID_GAP } from "../../limits.ts";
import { ALIGNS } from "../align.ts";
import { chooseFrom } from "../choose.ts";
import { requireFlag } from "../flag.ts";
import { rejectButtons } from "../reject/buttons.ts";
import { allowText } from "../require/text.ts";
import { requireWholeNumber } from "../require/whole-number.ts";

export const screenOptionsShape = {
  grid: requireFlag().optional(),
  paged: requireFlag().optional(),
  pageLabel: allowText(),
  selector: requireFlag().optional(),
  carousel: requireFlag().optional(),
  numbered: requireFlag().optional(),
  columns: requireWholeNumber(
    0,
    MAXIMUM_GRID_COLUMNS,
    `Use a whole number from 1 to ${MAXIMUM_GRID_COLUMNS}, or 0 for as many as fit.`,
  ).optional(),
  gap: requireWholeNumber(
    0,
    MAXIMUM_GRID_GAP,
    `Use a whole number of pixels from 0 to ${MAXIMUM_GRID_GAP}.`,
  ).optional(),
  align: chooseFrom(ALIGNS).optional(),
  buttons: rejectButtons(),
};

export type ScreenOptions = z.infer<z.ZodObject<typeof screenOptionsShape>>;
