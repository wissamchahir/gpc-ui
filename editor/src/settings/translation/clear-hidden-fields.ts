import type { JsonObject } from "../../document/json.ts";
import { applyOptionChanges, type OptionChanges } from "../../document/set-options.ts";
import { isFieldShown } from "../spec/is-field-shown.ts";
import type { KindSpec } from "../spec/kind-spec.ts";
import { listFieldKeys } from "../spec/list-field-keys.ts";
import { readValues } from "./read-values.ts";

function listHiddenKeys(spec: KindSpec, node: JsonObject): ReadonlySet<string> {
  const fields = spec.sections.flatMap((section) => section.fields);
  const values = readValues(spec.key, node);
  return new Set(
    fields.filter((field) => !isFieldShown(field, fields, values)).flatMap(listFieldKeys),
  );
}

function clearNewlyHidden(
  spec: KindSpec,
  node: JsonObject,
  hiddenBefore: ReadonlySet<string>,
  changes: OptionChanges,
): OptionChanges {
  const merged = applyOptionChanges(node, changes);
  const keys = [...listHiddenKeys(spec, merged)].filter(
    (key) => !hiddenBefore.has(key) && merged[key] !== undefined,
  );
  if (keys.length === 0) return changes;
  const cleared = { ...changes, ...Object.fromEntries(keys.map((key) => [key, undefined])) };
  return clearNewlyHidden(spec, node, hiddenBefore, cleared);
}

export const clearHiddenFields = (
  spec: KindSpec,
  node: JsonObject,
  changes: OptionChanges,
): OptionChanges => clearNewlyHidden(spec, node, listHiddenKeys(spec, node), changes);
