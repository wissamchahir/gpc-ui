import type { Codec } from "../codec.ts";

export const createChoiceSwitchCodec = (key: string, onValue: string): Codec => ({
  specKeys: [key],
  fileKeys: [key],
  read: (node) => ({ [key]: node[key] === onValue }),
  write: ({ changes }) => ({ [key]: changes[key] === true ? onValue : undefined }),
});
