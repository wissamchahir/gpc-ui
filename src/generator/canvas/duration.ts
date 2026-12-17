import { clampInteger } from "../../gpc/integer/arithmetic.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import type { Path } from "../menu/problem.ts";

interface Duration {
  readonly minimum: number;
  readonly maximum: number;
  readonly fallback: number;
  readonly whole?: true;
}

export function readSeconds(input: unknown, limits: Duration) {
  if (typeof input !== "number" || !Number.isFinite(input)) return limits.fallback;
  return clampInteger(limits.whole ? Math.round(input) : input, limits.minimum, limits.maximum);
}

export function readDuration(input: unknown, limits: Duration, path: Path) {
  const seconds = readSeconds(input, limits);
  const milliseconds = convertSecondsToMilliseconds(seconds);
  const notes =
    input === undefined || input === seconds
      ? []
      : [
          {
            path,
            message: `Set the duration to ${seconds} seconds. Use ${limits.minimum} to ${limits.maximum} seconds.`,
          },
        ];
  return { milliseconds, notes };
}
