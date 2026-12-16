import { requireInteger } from "./integer.ts";

export const describeWholeNumberRange = (minimum: number, maximum: number) =>
  `Use a whole number from ${minimum} to ${maximum}.`;

export const requireWholeNumber = (
  minimum: number,
  maximum: number,
  message = describeWholeNumberRange(minimum, maximum),
) => requireInteger(message).min(minimum, { error: message }).max(maximum, { error: message });
