import { describe, readDisplayName } from "../catalog/describe.ts";
import { isSettingKind } from "../catalog/kinds.ts";
import { readIdentifier } from "./identifiers.ts";
import { listItemPaths } from "./list-item-paths.ts";
import type { MenuFile } from "./menu-file.ts";
import type { Reference } from "./reference.ts";

export function listSettingReferences(file: MenuFile): readonly Reference[] {
  return listItemPaths(file).flatMap((path) => {
    const identifier = readIdentifier(file, path);
    if (identifier === null || !isSettingKind(describe(file, path))) return [];
    return [{ value: identifier, label: readDisplayName(file, path) ?? identifier }];
  });
}
