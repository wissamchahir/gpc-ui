import type { Picture, TextSize } from "./model.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";

export const MILLISECONDS_PER_SECOND = 1000;
export const STORED_MINIMUM = -32768;
export const STORED_MAXIMUM = 32767;
export const PICTURE_ROOM: Readonly<Record<Picture["place"], { width: number; height: number }>> = {
  titled: { width: OLED_WIDTH, height: 51 },
  full: { width: OLED_WIDTH, height: OLED_HEIGHT },
  text: { width: OLED_WIDTH, height: 30 },
};
export const GRAPH_SAMPLES = {
  screen: { minimum: 8, maximum: 64, initial: 64 },
  row: { minimum: 8, maximum: 32, initial: 16 },
} as const;
export const GRAPH_SAMPLE_MILLISECONDS = { minimum: 20, maximum: 2000, initial: 100 } as const;
export const LINE_CHARACTERS = 18;
export const MAXIMUM_UNIT_LENGTH = 3;
export const WELCOME_LINES: Readonly<Record<TextSize, number>> = { small: 3, medium: 2, large: 1 };
export const TEXT_LINES = 5;
export const DEFAULT_CLOSE_AFTER = 0;
export const DEFAULT_FAST_STEP = 10;
export const MINIMUM_FAST_STEP = 2;
export const MAXIMUM_FAST_STEP = 100;
export const MAXIMUM_SAVE_ID_CHARACTERS = 64;
export const MINIMUM_SAVED_MILLISECONDS = 300;
export const MAXIMUM_SAVED_MILLISECONDS = 10000;
export const DEFAULT_SAVED_MILLISECONDS = 1200;
export const MAXIMUM_STATUS_SETTINGS = 3;
export const MAXIMUM_WELCOME_SECONDS = 60;
export const DEFAULT_ROLL_MILLISECONDS = 700;
export const MAXIMUM_STEPS = 8;
export const STEP_LINES = 4;
export const RESULT_LINES = 2;
export const HELP_CHARACTERS = 100;
export const PAGE_TITLE_CHARACTERS = 14;
export const HEADER_CHARACTERS = 14;
export const MAXIMUM_SEVERAL = 15;
export const MAXIMUM_SEGMENTS = 4;
export const MAXIMUM_FOLDS = 31;
export const FOLD_MARK = 8;
export const PROFILE_NAME_CHARACTERS = 8;
export const MINIMUM_PROFILES = 1;
export const MAXIMUM_PROFILES = 16;

export const MAXIMUM_ICON_SIZE = 24;
export const MAXIMUM_STEPPED_RANGE = 1000;
export const PICK_FROM = 6;

export const SELECTOR_ARROW_ROOM = 11;
export const MAXIMUM_CLOSE_AFTER_SECONDS = 3600;
export const MAXIMUM_GRID_GAP = 20;
export const MINIMUM_SCREEN_SAVER_SECONDS = 5;
export const MAXIMUM_SCREEN_SAVER_SECONDS = 3600;
export const MINIMUM_SPLASH_SECONDS = 0.1;
export const MAXIMUM_SPLASH_SECONDS = 10;
export const MINIMUM_TILE_COLUMNS = 1;
export const MAXIMUM_TILE_COLUMNS = 4;
export const MAXIMUM_TILES = 16;
export const MAXIMUM_TILE_GAP = 20;
export const MINIMUM_TABLE_COLUMNS = 2;
export const MAXIMUM_TABLE_COLUMNS = 4;
export const MAXIMUM_TABLE_ROWS = 64;
export const MAXIMUM_TABLE_GAP = 40;
export const MINIMUM_COLUMN_WIDTH = 1;
export const MAXIMUM_COLUMN_WIDTH = 120;
export const TABLE_LINES = ["none", "header", "rows", "columns", "all"] as const;
export const MINIMUM_ROLL_MILLISECONDS = 100;
export const MAXIMUM_ROLL_MILLISECONDS = 10000;
export const MINIMUM_TEXT_COLUMNS = 2;
export const MAXIMUM_TEXT_COLUMNS = 4;
export const MAXIMUM_TEXT_COLUMNS_GAP = 30;
export const MAXIMUM_PADDING = 20;
export const MINIMUM_DIGITS = 1;
export const MAXIMUM_DIGITS = 6;
export const MAXIMUM_DECIMALS = 3;
