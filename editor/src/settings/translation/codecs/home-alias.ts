import type { Codec } from "../codec.ts";
import { readJson } from "../read-json.ts";

const ALIAS = "main";
const HOME = "home";

export const createHomeAliasCodec = (key: string): Codec => ({
  specKeys: [key],
  fileKeys: [key],
  read: (node) => {
    if (node[key] === undefined) return {};
    return { [key]: node[key] === ALIAS ? HOME : node[key] };
  },
  write: ({ changes }) => ({ [key]: readJson(changes[key]) }),
});
