import { z } from "zod";

const BAR_REMOVED =
  'the button bar is no longer drawn, so remove "buttons"; the Cross and Circle words are "drawing.legend", the back button is "drawing.back", and Reset or your own action can be a row';

export const rejectButtons = () => z.never({ error: BAR_REMOVED }).optional();
