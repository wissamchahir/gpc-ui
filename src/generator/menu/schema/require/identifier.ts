import { z } from "zod";
import { markOwner } from "../owner-problem.ts";

export const IDENTIFIER_PATTERN = /^[a-z][a-z0-9_]*$/i;

export const requireIdentifier = (message: string) =>
  z.string({ error: markOwner(message) }).regex(IDENTIFIER_PATTERN, { error: markOwner(message) });
