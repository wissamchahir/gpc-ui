import { z } from "zod";

export const requireFilledText = (message: string) =>
  z.string({ error: message }).refine((text) => text.trim() !== "", { error: message });
