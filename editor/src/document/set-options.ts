import { isJsonObject, type Json, type JsonObject } from "./json.ts";
import { updateMenuFile, type MenuFile } from "./menu-file.ts";
import type { Path } from "./path.ts";

export type OptionChanges = Readonly<Record<string, Json | undefined>>;

const isSameJson = (first: Json | undefined, second: Json | undefined): boolean =>
  JSON.stringify(first) === JSON.stringify(second);

export function applyOptionChanges(node: JsonObject, changes: OptionChanges): JsonObject {
  const isChanged = Object.entries(changes).some(([key, value]) => !isSameJson(node[key], value));
  if (!isChanged) return node;
  const kept = Object.entries(node).flatMap(([key, value]): [string, Json][] => {
    if (!Object.hasOwn(changes, key)) return [[key, value]];
    const next = changes[key];
    return next === undefined ? [] : [[key, next]];
  });
  const added = Object.entries(changes).filter(
    (entry): entry is [string, Json] => !Object.hasOwn(node, entry[0]) && entry[1] !== undefined,
  );
  return Object.fromEntries([...kept, ...added]);
}

export const setOptions = (file: MenuFile, path: Path, changes: OptionChanges): MenuFile | null =>
  updateMenuFile(file, path, (node) =>
    isJsonObject(node) ? applyOptionChanges(node, changes) : node,
  );
