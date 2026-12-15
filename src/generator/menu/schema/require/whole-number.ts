import { requireInteger } from "./integer.ts";

export const requireWholeNumber = (minimum: number, maximum: number, message: string) =>
  requireInteger(message).min(minimum, { error: message }).max(maximum, { error: message });
