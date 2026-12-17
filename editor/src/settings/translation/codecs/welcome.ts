import { DEFAULT_WELCOME_SECONDS } from "gpc-ui/generator/canvas/duration.ts";
import { readWelcomeTiming } from "gpc-ui/generator/canvas/screens.ts";
import { MILLISECONDS_PER_SECOND } from "gpc-ui/generator/menu/limits.ts";
import type { Codec } from "../codec.ts";

const WAIT = "wait";
const SECONDS = "seconds";

export const WELCOME_CODEC: Codec = {
  specKeys: [WAIT, SECONDS],
  fileKeys: [WAIT, SECONDS],
  read: (node) => {
    const { milliseconds } = readWelcomeTiming(node[SECONDS], node[WAIT]);
    return milliseconds
      ? { wait: false, seconds: milliseconds / MILLISECONDS_PER_SECOND }
      : { wait: true };
  },
  write: ({ before, changes }) => {
    const shouldWait = changes[WAIT] ?? before[WAIT];
    if (shouldWait || changes[SECONDS] === 0) return { wait: true, seconds: undefined };
    const seconds = changes[SECONDS] ?? before[SECONDS];
    return {
      wait: false,
      seconds: typeof seconds === "number" ? seconds : DEFAULT_WELCOME_SECONDS,
    };
  },
};
