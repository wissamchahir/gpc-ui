import type { z } from "zod";
import { describeUnknownKey } from "../unknown-keys.ts";

export const rejectKeysWhen =
  <Input extends object>(
    isRejecting: (input: Input) => boolean,
    rejected: readonly string[],
    known: readonly string[],
  ) =>
  (input: Input, context: z.RefinementCtx<Input>): void => {
    if (!isRejecting(input)) return;
    const present = Object.keys(input);
    for (const key of rejected.filter((name) => present.includes(name)))
      context.addIssue({ code: "custom", input, message: describeUnknownKey(key, known, present) });
  };
