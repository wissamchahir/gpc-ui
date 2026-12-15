import { z } from "zod";
import { describeUnknownKey } from "./unknown-keys.ts";

export const UNKNOWN_KEY_SEPARATOR = "\n";

export const buildStrictObject = <Shape extends z.core.$ZodLooseShape>(
  shape: Shape,
  message?: string,
) => {
  return z.strictObject(shape, {
    error: (issue) => {
      if (issue.code !== "unrecognized_keys") return message;
      const definition = issue.inst?._zod.def;
      const known =
        definition &&
        "shape" in definition &&
        typeof definition.shape === "object" &&
        definition.shape !== null
          ? Object.keys(definition.shape)
          : [];
      const present =
        typeof issue.input === "object" && issue.input !== null ? Object.keys(issue.input) : [];
      return issue.keys
        .map((key) => describeUnknownKey(key, known, present))
        .join(UNKNOWN_KEY_SEPARATOR);
    },
  });
};
