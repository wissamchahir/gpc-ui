import { z } from "zod";

export const WHOLE_NUMBER_MESSAGE = "Use a whole number.";

export const requireInteger = (message = WHOLE_NUMBER_MESSAGE) =>
  z.number({ error: message }).int({ error: message });
