import { z } from "zod";
import { markOwner } from "../owner-problem.ts";
import { requireInteger } from "../require/integer.ts";

export const BAR_RANGE_MESSAGE =
  '"bar" is [minimum, maximum], two whole numbers with minimum below maximum';
const BAR_MESSAGE = markOwner(BAR_RANGE_MESSAGE);
const barEnd = requireInteger(BAR_MESSAGE);

export const requireBarRange = () => z.tuple([barEnd, barEnd], { error: BAR_MESSAGE });
