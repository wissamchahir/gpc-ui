import type { Codec } from "../codec.ts";

const FOLD_KEY = "fold";
const OPEN = "open";
const FOLDED = "folded";

export const FOLD_CODEC: Codec = {
  specKeys: [FOLD_KEY],
  fileKeys: [FOLD_KEY],
  read: (node) => {
    if (node[FOLD_KEY] === true) return { [FOLD_KEY]: FOLDED };
    return node[FOLD_KEY] === false ? { [FOLD_KEY]: OPEN } : {};
  },
  write: ({ changes }) => {
    if (changes[FOLD_KEY] === FOLDED) return { [FOLD_KEY]: true };
    return { [FOLD_KEY]: changes[FOLD_KEY] === OPEN ? false : undefined };
  },
};
