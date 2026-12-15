import { MILLISECONDS_PER_SECOND } from "./limits.ts";

export function convertSecondsToMilliseconds(seconds: number): number {
  return Math.round(seconds * MILLISECONDS_PER_SECOND);
}
