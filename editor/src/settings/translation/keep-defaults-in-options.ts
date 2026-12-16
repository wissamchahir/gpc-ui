import { isJsonList, type JsonObject } from "../../document/json.ts";
import { applyOptionChanges, type OptionChanges } from "../../document/set-options.ts";

const OPTIONS_KEY = "options";
const DEFAULT_KEY = "default";
const CHOICE_KIND = "choice";
const MULTIPLE_KIND = "multiple";

function filterDefaults(kindKey: string, merged: JsonObject): OptionChanges {
  const options = merged[OPTIONS_KEY];
  const stored = merged[DEFAULT_KEY];
  if (!isJsonList(options) || stored === undefined) return {};
  if (kindKey === CHOICE_KIND) return options.includes(stored) ? {} : { [DEFAULT_KEY]: undefined };
  if (!isJsonList(stored)) return {};
  const kept = stored.filter((entry) => options.includes(entry));
  if (kept.length === stored.length) return {};
  return { [DEFAULT_KEY]: kept.length === 0 ? undefined : kept };
}

export function keepDefaultsInOptions(
  kindKey: string,
  node: JsonObject,
  changes: OptionChanges,
): OptionChanges {
  const isOptionsKind = kindKey === CHOICE_KIND || kindKey === MULTIPLE_KIND;
  if (!isOptionsKind || !Object.hasOwn(changes, OPTIONS_KEY)) return changes;
  return { ...changes, ...filterDefaults(kindKey, applyOptionChanges(node, changes)) };
}
