import type { JsonObject } from "../../document/json.ts";
import type { OptionChanges } from "../../document/set-options.ts";
import type { Values } from "./values.ts";

type CodecWrite = {
  readonly node: JsonObject;
  readonly before: Values;
  readonly changes: Values;
  readonly takenIdentifiers: ReadonlySet<string>;
};

export type Codec = {
  readonly specKeys: readonly string[];
  readonly fileKeys: readonly string[];
  readonly read: (node: JsonObject) => Values;
  readonly write: (input: CodecWrite) => OptionChanges;
};
