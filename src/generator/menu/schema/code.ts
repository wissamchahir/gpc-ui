import { z } from "zod";
import { markOwner } from "./owner-problem.ts";

const CODE_MESSAGE = "use your GPC code as one string, or an array of its lines";

export const codeSchema = z.union(
  [z.string(), z.array(z.string({ error: markOwner(CODE_MESSAGE) }))],
  { error: CODE_MESSAGE },
);
