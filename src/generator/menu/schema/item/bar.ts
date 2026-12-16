import { z } from "zod";
import { requireInteger } from "../require/integer.ts";

export const BAR_RANGE_MESSAGE = "Use two whole numbers, the lowest first.";
const barEnd = requireInteger();

export const requireBarRange = () => z.tuple([barEnd, barEnd], { error: BAR_RANGE_MESSAGE });
