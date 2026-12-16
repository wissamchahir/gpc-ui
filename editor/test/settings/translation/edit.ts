import type { JsonObject } from "../../../src/document/json.ts";
import { applyOptionChanges } from "../../../src/document/set-options.ts";
import { readValues } from "../../../src/settings/translation/read-values.ts";
import { translateChanges } from "../../../src/settings/translation/translate-changes.ts";
import type { Values } from "../../../src/settings/translation/values.ts";

export const TAKEN: ReadonlySet<string> = new Set(["rapid_fire"]);

export function edit(kindKey: string, node: JsonObject, changes: Values): JsonObject {
  return applyOptionChanges(node, translateChanges(kindKey, node, changes, TAKEN));
}

export const readEdited = (kindKey: string, node: JsonObject, changes: Values): Values =>
  readValues(kindKey, edit(kindKey, node, changes));
