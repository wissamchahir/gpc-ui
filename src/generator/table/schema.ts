import { z } from "zod";
import {
  MAXIMUM_COLUMN_WIDTH,
  MAXIMUM_TABLE_COLUMNS,
  MAXIMUM_TABLE_GAP,
  MAXIMUM_TABLE_ROWS,
  MINIMUM_COLUMN_WIDTH,
  MINIMUM_TABLE_COLUMNS,
  TABLE_LINES,
} from "../menu/limits.ts";
import { TEXT_SIZES } from "../menu/model.ts";
import { chooseAtKey } from "../menu/schema/choose.ts";
import { requireFlagAtKey } from "../menu/schema/flag.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { ALIGNS } from "../menu/schema/align.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { panelValueSchema } from "../menu/schema/item/panel-value.ts";
import { requirePadding } from "../menu/schema/item/padding.ts";
import { requirePixels } from "../menu/schema/item/pixels.ts";

const DEFAULT_TABLE_GAP = 6;

const DEFAULT_TABLE_LINES = "header";

const COLUMNS_MESSAGE = markOwner(
  `a table needs "columns": ${MINIMUM_TABLE_COLUMNS} to ${MAXIMUM_TABLE_COLUMNS} of them, a label and up to three values, like ["Gun", "Dmg"]`,
);

const ROWS_MESSAGE = markOwner(
  `a table needs "rows": 1 to ${MAXIMUM_TABLE_ROWS} of them, each a list of cells`,
);

const CELL_MESSAGE = 'a cell is text, a number, { "setting": id } or { "value": variable }';

const WIDTH_MESSAGE = markOwner(
  `"width" is "fill", "auto" or a whole number of pixels from ${MINIMUM_COLUMN_WIDTH} to ${MAXIMUM_COLUMN_WIDTH}`,
);

const columnSchema = z.union(
  [
    z.string(),
    buildStrictObject({
      title: allowText(),
      align: chooseAtKey("align", ALIGNS).optional(),
      width: z
        .union(
          [
            z.enum(["fill", "auto"], { error: WIDTH_MESSAGE }),
            requireWholeNumber(MINIMUM_COLUMN_WIDTH, MAXIMUM_COLUMN_WIDTH, WIDTH_MESSAGE),
          ],
          { error: WIDTH_MESSAGE },
        )
        .optional(),
    }),
  ],
  { error: COLUMNS_MESSAGE },
);

const cellSchema = z.union(
  [
    z.string(),
    z.number(),
    panelValueSchema.refine((value) => value.setting !== undefined || value.value !== undefined, {
      error: CELL_MESSAGE,
    }),
  ],
  { error: CELL_MESSAGE },
);

export const tableSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  table: requireText(),
  title: allowText(),
  columns: z
    .array(columnSchema, { error: COLUMNS_MESSAGE })
    .min(MINIMUM_TABLE_COLUMNS, { error: COLUMNS_MESSAGE })
    .max(MAXIMUM_TABLE_COLUMNS, { error: COLUMNS_MESSAGE }),
  rows: z
    .array(z.array(cellSchema, { error: ROWS_MESSAGE }), { error: ROWS_MESSAGE })
    .min(1, { error: ROWS_MESSAGE })
    .max(MAXIMUM_TABLE_ROWS, { error: ROWS_MESSAGE }),
  header: requireFlagAtKey("header").optional(),
  lines: chooseAtKey("lines", TABLE_LINES).default(DEFAULT_TABLE_LINES),
  gap: requirePixels("gap", MAXIMUM_TABLE_GAP).default(DEFAULT_TABLE_GAP),
  padding: requirePadding().optional(),
  font: chooseAtKey("font", TEXT_SIZES).optional(),
});

export type TableFile = z.infer<typeof tableSchema>;
