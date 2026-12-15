import { MAXIMUM_DECIMALS } from "../../limits.ts";
import { markOwner } from "../owner-problem.ts";
import { requireWholeNumber } from "../require/whole-number.ts";

export const requireDecimals = () =>
  requireWholeNumber(
    0,
    MAXIMUM_DECIMALS,
    markOwner(`"decimals" must be a whole number from 0 to ${MAXIMUM_DECIMALS}`),
  ).optional();
