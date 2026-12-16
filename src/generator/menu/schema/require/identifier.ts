import { z } from "zod";

export const IDENTIFIER_PATTERN = /^[a-z][a-z0-9_]*$/i;

export const requireIdentifier = (message: string) =>
  z.string({ error: message }).regex(IDENTIFIER_PATTERN, { error: message });
