import { DEFAULT_ROLL_MILLISECONDS } from "gpc-ui/generator/menu/limits.ts";
import type { Codec } from "../codec.ts";

const ROLL_KEY = "roll";

export const ROLL_CODEC: Codec = {
  specKeys: [ROLL_KEY],
  fileKeys: [ROLL_KEY],
  read: (node) => {
    const roll = node[ROLL_KEY];
    if (roll === true) return { [ROLL_KEY]: DEFAULT_ROLL_MILLISECONDS };
    return typeof roll === "number" ? { [ROLL_KEY]: roll } : {};
  },
  write: ({ changes }) => {
    const roll = changes[ROLL_KEY];
    return { [ROLL_KEY]: typeof roll === "number" ? roll : undefined };
  },
};
