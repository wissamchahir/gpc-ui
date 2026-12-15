import { z } from "zod";
import { suggestAlternatives } from "./suggest-key.ts";
import { TEXT_SIZES } from "../model.ts";

export const chooseTextSize = (purpose: string) =>
  z.enum(TEXT_SIZES, {
    error: (issue) => `${purpose}: ${suggestAlternatives(String(issue.input), TEXT_SIZES)}`,
  });
