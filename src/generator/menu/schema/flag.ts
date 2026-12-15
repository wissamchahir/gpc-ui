import { z } from "zod";
import { markOwner } from "./owner-problem.ts";

export const requireFlag = (message = "use true or false") => z.boolean({ error: message });

export const requireFlagAtKey = (key: string) =>
  requireFlag(markOwner(`"${key}" must be true or false`));
