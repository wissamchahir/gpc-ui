import { z } from "zod";
import {
  MAXIMUM_SCREEN_SAVER_SECONDS,
  MINIMUM_SCREEN_SAVER_SECONDS,
  MAXIMUM_WELCOME_SECONDS,
} from "../menu/limits.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { requireFlag } from "../menu/schema/flag.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import type { Path, Problem } from "../menu/problem.ts";
import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { readDuration } from "./duration.ts";
import { readCanvas } from "./reader.ts";
import { SPLASH_DURATION } from "./splash.ts";
import type { Sources } from "./value.ts";

const field = z.unknown().optional();
const flag = requireFlag();
const wakeTrigger = chooseFrom(["menu", "button"]);
const DEFAULT_IDLE_SECONDS = 60;
export const DEFAULT_WELCOME_SECONDS = 5;
const WELCOME_DURATION = { minimum: 0, maximum: MAXIMUM_WELCOME_SECONDS, fallback: 0 };
const SLEEP_DURATION = {
  minimum: 0,
  maximum: MAXIMUM_SCREEN_SAVER_SECONDS,
  fallback: DEFAULT_IDLE_SECONDS,
};
export const SAVER_DURATION = {
  minimum: MINIMUM_SCREEN_SAVER_SECONDS,
  maximum: MAXIMUM_SCREEN_SAVER_SECONDS,
  fallback: DEFAULT_IDLE_SECONDS,
  whole: true,
} as const;

export const splashSchema = buildStrictObject(
  { seconds: field, parts: field },
  "Set the splash duration and parts.",
);
export const welcomeSchema = buildStrictObject(
  {
    wait: field,
    seconds: field,
    once: field,
    parts: field,
  },
  "Set the welcome timing and parts.",
);
export const statusSchema = z.union(
  [
    z.literal(false),
    buildStrictObject({
      sleepAfter: field,
      wakeOn: field,
      parts: field,
    }),
  ],
  { error: "Turn status off or set the sleep timer and parts." },
);
export const screenSaverSchema = z.union(
  [z.literal(false), buildStrictObject({ after: field, parts: field })],
  { error: "Turn the screen saver off or set the delay and parts." },
);

function readOption<Value>(input: unknown, schema: z.ZodType<Value>, fallback: Value, path: Path) {
  if (input === undefined) return { value: fallback, notes: [] };
  const parsed = schema.safeParse(input);
  if (parsed.success) return { value: parsed.data, notes: [] };
  return { value: fallback, notes: parsed.error.issues.map(({ message }) => ({ path, message })) };
}

export function readCanvases(file: ParsedMenuFile, sources: Sources) {
  const { splash, welcome, status, screenSaver } = file;
  function readScreen(
    screen: "splash" | "welcome" | "status" | "screenSaver",
    input: unknown,
    ...options: { notes: readonly Problem[] }[]
  ) {
    const canvas = readCanvas(input, [screen, "parts"], sources);
    return {
      parts: canvas.parts,
      notes: [...options.flatMap(({ notes }) => notes), ...canvas.notes],
    };
  }
  function readSplash() {
    if (!splash) return null;
    const duration = readDuration(splash.seconds, SPLASH_DURATION, ["splash", "seconds"]);
    return { ...readScreen("splash", splash.parts, duration), milliseconds: duration.milliseconds };
  }
  function readWelcome() {
    if (!welcome) return null;
    const duration = readDuration(welcome.seconds, WELCOME_DURATION, ["welcome", "seconds"]);
    const wait = readOption(welcome.wait, flag, !duration.milliseconds, ["welcome", "wait"]);
    const once = readOption(welcome.once, flag, false, ["welcome", "once"]);
    return {
      ...readScreen("welcome", welcome.parts, duration, wait, once),
      once: once.value,
      milliseconds: wait.value
        ? 0
        : duration.milliseconds || convertSecondsToMilliseconds(DEFAULT_WELCOME_SECONDS),
    };
  }
  function readStatus() {
    if (status === false) return null;
    const duration = readDuration(status?.sleepAfter, SLEEP_DURATION, ["status", "sleepAfter"]);
    const wake = readOption(status?.wakeOn, wakeTrigger, "menu", ["status", "wakeOn"]);
    return {
      ...readScreen("status", status?.parts, duration, wake),
      sleepMilliseconds: duration.milliseconds,
      wakeOn: wake.value,
    };
  }
  function readScreenSaver() {
    if (!screenSaver) return null;
    const duration = readDuration(screenSaver.after, SAVER_DURATION, ["screenSaver", "after"]);
    return {
      ...readScreen("screenSaver", screenSaver.parts, duration),
      afterMilliseconds: duration.milliseconds,
    };
  }
  return {
    splash: readSplash(),
    welcome: readWelcome(),
    status: readStatus(),
    screenSaver: readScreenSaver(),
  };
}
