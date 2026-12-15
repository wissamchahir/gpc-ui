import { FONTS } from "../../simulator/display/font.ts";

export const readFontWidth = (fontSize: number) => FONTS[fontSize]?.width ?? NaN;

export const readFontHeight = (fontSize: number) => FONTS[fontSize]?.height ?? NaN;
