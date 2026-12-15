import { markOwner } from "../owner-problem.ts";
import { requireWholeNumber } from "../require/whole-number.ts";

export const requirePixels = (key: string, maximum: number) =>
  requireWholeNumber(
    0,
    maximum,
    markOwner(`"${key}" is a whole number of pixels from 0 to ${maximum}`),
  );
