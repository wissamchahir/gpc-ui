import { DEFAULT_WELCOME_SECONDS } from "gpc-ui/generator/canvas/screens.ts";
import type { Codec } from "../codec.ts";

const WAIT = "wait";
const SECONDS = "seconds";

export const WELCOME_CODEC: Codec = {
  specKeys: [WAIT, SECONDS],
  fileKeys: [WAIT, SECONDS],
  read: (node) => {
    const seconds = node[SECONDS];
    const shouldWait = node[WAIT] ?? !seconds;
    return {
      wait: shouldWait,
      seconds: shouldWait ? undefined : seconds || DEFAULT_WELCOME_SECONDS,
    };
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
