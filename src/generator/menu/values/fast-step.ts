import { DEFAULT_FAST_STEP } from "../limits.ts";

export function resolveFastStep(given: boolean | number): number {
  if (given === true) return DEFAULT_FAST_STEP;
  return given === false ? 0 : given;
}
