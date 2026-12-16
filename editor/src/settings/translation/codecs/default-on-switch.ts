import type { Json } from "../../../document/json.ts";
import type { Codec } from "../codec.ts";

export const createDefaultOnSwitchCodec = (key: string, offValue: Json): Codec => ({
  specKeys: [key],
  fileKeys: [key],
  read: (node) => ({ [key]: node[key] !== offValue }),
  write: ({ node, changes }) => {
    if (changes[key] === false) return { [key]: offValue };
    if (changes[key] !== true) return { [key]: undefined };
    const existing = node[key];
    return existing === undefined || existing === offValue ? { [key]: undefined } : {};
  },
});
