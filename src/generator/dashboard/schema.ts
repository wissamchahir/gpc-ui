import { z } from "zod";
import {
  MAXIMUM_TILE_COLUMNS,
  MAXIMUM_TILE_GAP,
  MAXIMUM_TILES,
  MINIMUM_TILE_COLUMNS,
} from "../menu/limits.ts";
import { TEXT_SIZES } from "../menu/model.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { requireScreenId } from "../menu/schema/require/screen-id.ts";
import { mention } from "../menu/mention.ts";
import { ALIGNS } from "../menu/schema/align.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { requireInteger } from "../menu/schema/require/integer.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";
import { commonShape } from "../menu/schema/item/common.ts";
import { panelValueShape } from "../menu/schema/item/panel-value.ts";
import { requirePadding } from "../menu/schema/item/padding.ts";
import { requirePixels } from "../menu/schema/item/pixels.ts";

const DEFAULT_TILE_COLUMNS = 2;

const DEFAULT_TILE_GAP = 4;

const MINIMUM_TILE_SPAN = 1;

const DEFAULT_TILE_ALIGN = "center";

const DEFAULT_TILE_FONT = "auto";

const TILE_MESSAGE = `Give the tile a ${mention("label")}, and a ${mention("value")} or ${mention("setting")}.`;

const TILES_MESSAGE = `Add 1 to ${MAXIMUM_TILES} tiles. ${TILE_MESSAGE}`;

const SPAN_MESSAGE = `Use a whole number of ${MINIMUM_TILE_SPAN} or more.`;

const tileSchema = buildStrictObject(
  {
    label: requireText(),
    ...panelValueShape,
    span: requireInteger(SPAN_MESSAGE)
      .min(MINIMUM_TILE_SPAN, { error: SPAN_MESSAGE })
      .default(MINIMUM_TILE_SPAN),
  },
  TILE_MESSAGE,
);

export const dashboardSchema = buildStrictObject({
  ...commonShape,
  id: requireScreenId().optional(),
  dashboard: requireText(),
  title: allowText(),
  columns: requireWholeNumber(MINIMUM_TILE_COLUMNS, MAXIMUM_TILE_COLUMNS).default(
    DEFAULT_TILE_COLUMNS,
  ),
  tiles: z
    .array(tileSchema, { error: TILES_MESSAGE })
    .min(1, { error: TILES_MESSAGE })
    .max(MAXIMUM_TILES, { error: TILES_MESSAGE }),
  gap: requirePixels(MAXIMUM_TILE_GAP).default(DEFAULT_TILE_GAP),
  padding: requirePadding().optional(),
  align: chooseFrom(ALIGNS).default(DEFAULT_TILE_ALIGN),
  frame: requireFlag().default(false),
  font: chooseFrom([...TEXT_SIZES, "auto"]).default(DEFAULT_TILE_FONT),
});

export type DashboardFile = z.infer<typeof dashboardSchema>;
