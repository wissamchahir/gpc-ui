import { z } from "zod";
import { markOwner } from "../owner-problem.ts";

const VARIABLE_PATTERN = /^[a-z_][a-z0-9_]*$/i;

const VARIABLE_MESSAGE = markOwner(
  '"value" is the name of a variable in your own code, like "my_kills"',
);

export const requireVariable = () =>
  z.string({ error: VARIABLE_MESSAGE }).regex(VARIABLE_PATTERN, { error: VARIABLE_MESSAGE });
