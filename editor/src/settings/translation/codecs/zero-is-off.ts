import type { Codec } from "../codec.ts";
import { readJson } from "../read-json.ts";

const OFF = 0;

export const createZeroIsOffCodec = (key: string): Codec => ({
  specKeys: [key],
  fileKeys: [key],
  read: (node) => (node[key] === undefined || node[key] === OFF ? {} : { [key]: node[key] }),
  write: ({ changes }) => ({ [key]: changes[key] === OFF ? undefined : readJson(changes[key]) }),
});
