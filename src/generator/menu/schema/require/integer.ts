import { z } from "zod";

export const requireInteger = (message: string) =>
  z.number({ error: message }).int({ error: message });
