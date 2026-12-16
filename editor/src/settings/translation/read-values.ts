import type { JsonObject } from "../../document/json.ts";
import { findCodecs } from "./kind-codecs.ts";
import type { Values } from "./values.ts";

const omitUndefined = (values: Values): Values =>
  Object.fromEntries(Object.entries(values).filter((entry) => entry[1] !== undefined));

export function readValues(kindKey: string, node: JsonObject): Values {
  const codecs = findCodecs(kindKey);
  const owned = new Set(codecs.flatMap((codec) => codec.fileKeys));
  const own = Object.fromEntries(Object.entries(node).filter(([key]) => !owned.has(key)));
  return codecs.reduce<Values>(
    (values, codec) => ({ ...values, ...omitUndefined(codec.read(node)) }),
    own,
  );
}
