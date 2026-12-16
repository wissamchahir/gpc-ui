import type { JsonObject } from "../../document/json.ts";
import type { OptionChanges } from "../../document/set-options.ts";
import { findSpec } from "../spec/find-spec.ts";
import { applyExclusions } from "./apply-exclusions.ts";
import { clearHiddenFields } from "./clear-hidden-fields.ts";
import { keepDefaultsInOptions } from "./keep-defaults-in-options.ts";
import type { Values } from "./values.ts";
import { writeChanges } from "./write-changes.ts";

export function translateChanges(
  kindKey: string,
  node: JsonObject,
  changes: Values,
  takenIdentifiers: ReadonlySet<string>,
): OptionChanges {
  const written = writeChanges(kindKey, node, changes, takenIdentifiers);
  const excluded = applyExclusions(kindKey, node, written);
  const kept = keepDefaultsInOptions(kindKey, node, excluded);
  const spec = findSpec(kindKey);
  return spec === null ? kept : clearHiddenFields(spec, node, kept);
}
