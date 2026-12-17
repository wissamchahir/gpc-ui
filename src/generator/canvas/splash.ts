import { MAXIMUM_SPLASH_SECONDS, MINIMUM_SPLASH_SECONDS } from "../menu/limits.ts";
import { readSeconds } from "./duration.ts";

export const DEFAULT_SPLASH_SECONDS = 1.5;
export const SPLASH_DURATION = {
  minimum: MINIMUM_SPLASH_SECONDS,
  maximum: MAXIMUM_SPLASH_SECONDS,
  fallback: DEFAULT_SPLASH_SECONDS,
};

export const readSplashSeconds = (seconds: unknown) => readSeconds(seconds, SPLASH_DURATION);
