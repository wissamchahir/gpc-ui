import { describe, readDisplayName } from "../catalog/describe.ts";
import type { ItemKey } from "../catalog/kinds.ts";
import { readIdentifier } from "./identifiers.ts";
import { listItemPaths } from "./list-item-paths.ts";
import type { MenuFile } from "./menu-file.ts";
import type { ReferenceTarget } from "./reference-target.ts";
import { SCREEN_KIND_KEYS } from "./screen-kind-keys.ts";

export function listScreenReferences(
  file: MenuFile,
  kindKey?: ItemKey,
): readonly ReferenceTarget[] {
  const allowed = kindKey === undefined ? SCREEN_KIND_KEYS : [kindKey];
  return listItemPaths(file).flatMap((path) => {
    const kind = describe(file, path);
    if (kind === null || !allowed.some((key) => key === kind.key)) return [];
    return [
      {
        path,
        label: readDisplayName(file, path) ?? kind.label,
        identifier: readIdentifier(file, path),
      },
    ];
  });
}
