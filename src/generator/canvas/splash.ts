import { z } from "zod";
import { MAXIMUM_SPLASH_SECONDS, MINIMUM_SPLASH_SECONDS } from "../menu/limits.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { readCanvas } from "./reader.ts";

export const DEFAULT_SPLASH_SECONDS = 1.5;

export function readSplashSeconds(seconds: unknown): number {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) return DEFAULT_SPLASH_SECONDS;
  return Math.max(MINIMUM_SPLASH_SECONDS, Math.min(MAXIMUM_SPLASH_SECONDS, seconds));
}

export const splashSchema = buildStrictObject(
  {
    seconds: z.unknown().optional(),
    parts: z.unknown().optional(),
  },
  "Set the splash duration and parts.",
).transform(({ seconds, parts }) => {
  const canvas = readCanvas(parts, ["splash", "parts"]);
  const duration = readSplashSeconds(seconds);
  const milliseconds = convertSecondsToMilliseconds(duration);
  if (seconds === undefined || duration === seconds) return { ...canvas, milliseconds };
  return {
    ...canvas,
    milliseconds,
    notes: [
      {
        path: ["splash", "seconds"],
        message: `The splash lasts ${duration} seconds. Use ${MINIMUM_SPLASH_SECONDS} to ${MAXIMUM_SPLASH_SECONDS} seconds.`,
      },
      ...canvas.notes,
    ],
  };
});
