import { clampInteger } from "../../gpc/integer/arithmetic.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import {
  MAXIMUM_SCREEN_SAVER_SECONDS,
  MINIMUM_SCREEN_SAVER_SECONDS,
  MAXIMUM_SPLASH_SECONDS,
  MINIMUM_SPLASH_SECONDS,
  MAXIMUM_WELCOME_SECONDS,
} from "../menu/limits.ts";
import type { Path } from "../menu/problem.ts";

interface Duration {
  readonly minimum: number;
  readonly maximum: number;
  readonly fallback: number;
  readonly isWhole?: true;
}

const DEFAULT_IDLE_SECONDS = 60;
export const DEFAULT_WELCOME_SECONDS = 5;
export const DURATIONS = {
  splash: { minimum: MINIMUM_SPLASH_SECONDS, maximum: MAXIMUM_SPLASH_SECONDS, fallback: 1.5 },
  welcome: { minimum: 0, maximum: MAXIMUM_WELCOME_SECONDS, fallback: 0 },
  status: { minimum: 0, maximum: MAXIMUM_SCREEN_SAVER_SECONDS, fallback: DEFAULT_IDLE_SECONDS },
  screenSaver: {
    minimum: MINIMUM_SCREEN_SAVER_SECONDS,
    maximum: MAXIMUM_SCREEN_SAVER_SECONDS,
    fallback: DEFAULT_IDLE_SECONDS,
    isWhole: true,
  },
} as const;

export function readSeconds(input: unknown, limits: Duration) {
  if (typeof input !== "number" || !Number.isFinite(input)) return limits.fallback;
  return clampInteger(limits.isWhole ? Math.round(input) : input, limits.minimum, limits.maximum);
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
            message: `Use a duration from ${limits.minimum} to ${limits.maximum} seconds.`,
          },
        ];
  return { milliseconds, notes };
}
