import type { Codec } from "../codec.ts";

const LAYOUT_KEY = "layout";
const LAYOUT_FILE_KEYS = ["grid", "paged", "selector", "carousel"] as const;

export const LAYOUT_CODEC: Codec = {
  specKeys: [LAYOUT_KEY],
  fileKeys: LAYOUT_FILE_KEYS,
  read: (node) => {
    const layout = LAYOUT_FILE_KEYS.find((key) => node[key] === true);
    return layout === undefined ? {} : { [LAYOUT_KEY]: layout };
  },
  write: ({ changes }) =>
    Object.fromEntries(
      LAYOUT_FILE_KEYS.map((key) => [key, changes[LAYOUT_KEY] === key ? true : undefined]),
    ),
};
