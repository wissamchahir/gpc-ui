import { z } from "zod";

const CODE_MESSAGE = "Use your GPC code as one text, or as a list of lines.";

export const codeSchema = z.union([z.string(), z.array(z.string({ error: CODE_MESSAGE }))], {
  error: CODE_MESSAGE,
});
