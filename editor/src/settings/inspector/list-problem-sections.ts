import type { ComponentProblem } from "../component-problems.ts";
import type { KindSpec } from "../spec/kind-spec.ts";
import { listFieldKeys } from "../spec/list-field-keys.ts";

export function listProblemSections(
  sections: KindSpec["sections"],
  problems: readonly ComponentProblem[],
): readonly string[] {
  const problemKeys = new Set(problems.map((problem) => problem.place.field?.key));
  return sections
    .filter((section) => section.fields.flatMap(listFieldKeys).some((key) => problemKeys.has(key)))
    .map((section) => section.title);
}
