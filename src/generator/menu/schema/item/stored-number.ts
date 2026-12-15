import { z } from "zod";
import { markOwner } from "../owner-problem.ts";

export const requireStoredNumber = (key: string) =>
  z.number({ error: markOwner(`"${key}" must be a number`) });
