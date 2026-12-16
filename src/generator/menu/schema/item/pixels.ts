import { requireWholeNumber } from "../require/whole-number.ts";

export const requirePixels = (maximum: number) =>
  requireWholeNumber(0, maximum, `Use a whole number of pixels from 0 to ${maximum}.`);
