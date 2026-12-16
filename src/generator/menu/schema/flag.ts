import { z } from "zod";

export const requireFlag = (message = "Choose on or off.") => z.boolean({ error: message });
