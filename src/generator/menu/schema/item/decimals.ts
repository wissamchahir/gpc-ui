import { MAXIMUM_DECIMALS } from "../../limits.ts";
import { requireWholeNumber } from "../require/whole-number.ts";

export const requireDecimals = () => requireWholeNumber(0, MAXIMUM_DECIMALS).optional();
