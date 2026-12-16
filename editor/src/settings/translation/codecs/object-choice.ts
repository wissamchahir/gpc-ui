import { isJsonObject, type Json } from "../../../document/json.ts";
import type { Codec } from "../codec.ts";
import { readJson } from "../read-json.ts";

export type ObjectChoice = {
  readonly key: string;
  readonly property: string;
  readonly readWhenUnset: Json | undefined;
  readonly writeWhenUnset: Json | undefined;
};

export const createObjectChoiceCodec = ({
  key,
  property,
  readWhenUnset,
  writeWhenUnset,
}: ObjectChoice): Codec => ({
  specKeys: [key],
  fileKeys: [key],
  read: (node) => {
    const stored = node[key];
    if (!isJsonObject(stored)) return stored === undefined ? {} : { [key]: stored };
    return { [key]: stored[property] ?? readWhenUnset };
  },
  write: ({ node, changes }) => {
    const choice = readJson(changes[key]);
    const stored = node[key];
    if (!isJsonObject(stored)) return { [key]: choice };
    const next = Object.fromEntries(
      Object.entries({ ...stored, [property]: choice ?? writeWhenUnset }).filter(
        (entry): entry is [string, Json] => entry[1] !== undefined,
      ),
    );
    return { [key]: Object.keys(next).length === 0 ? undefined : next };
  },
});
