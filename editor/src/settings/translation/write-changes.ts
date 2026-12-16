import type { JsonObject } from "../../document/json.ts";
import type { OptionChanges } from "../../document/set-options.ts";
import { findSpec } from "../spec/find-spec.ts";
import { findCodecs } from "./kind-codecs.ts";
import { readJson } from "./read-json.ts";
import { readValues } from "./read-values.ts";
import type { Values } from "./values.ts";

const readSwitchKeys = (kindKey: string): ReadonlySet<string> =>
  new Set(
    (findSpec(kindKey)?.sections ?? [])
      .flatMap((section) => section.fields)
      .filter((field) => field.control === "switch")
      .map((field) => field.key),
  );

export function writeChanges(
  kindKey: string,
  node: JsonObject,
  changes: Values,
  takenIdentifiers: ReadonlySet<string>,
): OptionChanges {
  const codecs = findCodecs(kindKey);
  const switchKeys = readSwitchKeys(kindKey);
  const owned = new Set(codecs.flatMap((codec) => codec.specKeys));
  const before = readValues(kindKey, node);
  const direct = Object.entries(changes)
    .filter(([key]) => !owned.has(key))
    .map(([key, value]) => [
      key,
      switchKeys.has(key) && value === false ? undefined : readJson(value),
    ]);
  const translated = codecs
    .filter((codec) => codec.specKeys.some((key) => Object.hasOwn(changes, key)))
    .map((codec) => codec.write({ node, before, changes, takenIdentifiers }));
  return Object.assign(Object.fromEntries(direct), ...translated);
}
