import { DEFAULT_ROLL_MILLISECONDS } from "../limits.ts";

export function readRoll(given: boolean | number | undefined): number {
  if (given === undefined || given === false) return 0;
  return given === true ? DEFAULT_ROLL_MILLISECONDS : given;
}
