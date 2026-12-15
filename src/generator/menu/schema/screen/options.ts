import type { z } from "zod";
import { MAXIMUM_GRID_COLUMNS } from "../../measure/geometry.ts";
import { MAXIMUM_GRID_GAP } from "../../limits.ts";
import { ALIGNS } from "../align.ts";
import { chooseAtKey } from "../choose.ts";
import { requireFlagAtKey } from "../flag.ts";
import { markOwner } from "../owner-problem.ts";
import { rejectButtons } from "../reject/buttons.ts";
import { allowText } from "../require/text.ts";
import { requireWholeNumber } from "../require/whole-number.ts";

export const screenOptionsShape = {
  grid: requireFlagAtKey("grid").optional(),
  paged: requireFlagAtKey("paged").optional(),
  pageLabel: allowText(),
  selector: requireFlagAtKey("selector").optional(),
  carousel: requireFlagAtKey("carousel").optional(),
  numbered: requireFlagAtKey("numbered").optional(),
  columns: requireWholeNumber(
    0,
    MAXIMUM_GRID_COLUMNS,
    markOwner(
      `"columns" is how many icons sit side by side, 1 to ${MAXIMUM_GRID_COLUMNS}, or 0 for as many as fit`,
    ),
  ).optional(),
  gap: requireWholeNumber(
    0,
    MAXIMUM_GRID_GAP,
    markOwner(`"gap" is a whole number of pixels from 0 to ${MAXIMUM_GRID_GAP} between the cells`),
  ).optional(),
  align: chooseAtKey("align", ALIGNS).optional(),
  buttons: rejectButtons(),
};

export type ScreenOptions = z.infer<z.ZodObject<typeof screenOptionsShape>>;
