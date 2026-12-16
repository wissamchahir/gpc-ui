import { z } from "zod";
import { suggestAlternatives } from "./suggest-key.ts";
import { formatQuotedList } from "../../words/quoted-list.ts";

export const describeChoices = (values: readonly string[]) =>
  `Pick one of ${formatQuotedList(values)}.`;

export const chooseFrom = <const Values extends readonly [string, ...string[]]>(
  values: Values,
  message = describeChoices(values),
) => z.enum(values, { error: message });

export const suggestChoice = <const Values extends readonly [string, ...string[]]>(
  values: Values,
) =>
  z.enum(values, {
    error: (issue) => suggestAlternatives(String(issue.input), values),
  });
