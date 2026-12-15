import { z } from "zod";
import { suggestAlternatives } from "./suggest-key.ts";
import { formatQuotedList } from "../../words/quoted-list.ts";
import { markOwner } from "./owner-problem.ts";

export const chooseFrom = <const Values extends readonly [string, ...string[]]>(
  values: Values,
  message = `use ${formatQuotedList(values)}`,
) => z.enum(values, { error: message });

export const chooseAtKey = <const Values extends readonly [string, ...string[]]>(
  key: string,
  values: Values,
) => chooseFrom(values, markOwner(`"${key}" can be ${formatQuotedList(values)}`));

export const suggestChoice = <const Values extends readonly [string, ...string[]]>(
  values: Values,
  purpose: string,
) =>
  z.enum(values, {
    error: (issue) => `${purpose}: ${suggestAlternatives(String(issue.input), values)}`,
  });
