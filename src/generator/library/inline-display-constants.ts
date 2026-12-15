import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";

const DISPLAY_CONSTANTS = [
  "OLED_WIDTH",
  "OLED_HEIGHT",
  "OLED_FONT_SMALL_WIDTH",
  "OLED_FONT_MEDIUM_WIDTH",
  "OLED_FONT_LARGE_WIDTH",
  "OLED_FONT_SMALL_HEIGHT",
  "OLED_FONT_MEDIUM_HEIGHT",
  "OLED_FONT_LARGE_HEIGHT",
  "ASCII_ASTERISK",
  "ASCII_DIGIT0",
  "ASCII_EXCLAMATION",
  "ASCII_GREATER_THAN",
  "ASCII_LESS_THAN",
  "ASCII_LOWER_I",
  "ASCII_MINUS",
  "ASCII_PERCENT",
  "ASCII_PERIOD",
  "ASCII_PLUS",
  "ASCII_SLASH",
  "ASCII_UPPER_F",
  "ASCII_UPPER_N",
  "ASCII_UPPER_O",
  "OLED_FONT_SMALL",
  "OLED_FONT_MEDIUM",
  "OLED_FONT_LARGE",
] as const;

export const inlineDisplayConstants = (text: string) =>
  DISPLAY_CONSTANTS.reduce(
    (inlined, name) =>
      inlined.replace(new RegExp(`\\b${name}\\b`, "g"), String(GENERATED_CONSTANTS[name])),
    text,
  );
