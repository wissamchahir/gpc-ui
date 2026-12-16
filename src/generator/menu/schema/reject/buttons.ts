import { mention } from "../../mention.ts";
import { z } from "zod";

const BAR_REMOVED = `The button bar is no longer drawn. Take it out: the Cross and Circle words are now ${mention("drawing.legend")}, the back button is ${mention("drawing.back")}, and Reset or your own action can be a row.`;

export const rejectButtons = () => z.never({ error: BAR_REMOVED }).optional();
