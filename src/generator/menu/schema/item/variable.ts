import { z } from "zod";

const VARIABLE_PATTERN = /^[a-z_][a-z0-9_]*$/i;

const VARIABLE_MESSAGE = 'Use the name of a variable in your code, like "my_kills".';

export const requireVariable = () =>
  z.string({ error: VARIABLE_MESSAGE }).regex(VARIABLE_PATTERN, { error: VARIABLE_MESSAGE });
