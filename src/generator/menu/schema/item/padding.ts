import { MAXIMUM_PADDING } from "../../limits.ts";
import { requirePixels } from "./pixels.ts";

export const requirePadding = () => requirePixels(MAXIMUM_PADDING);
