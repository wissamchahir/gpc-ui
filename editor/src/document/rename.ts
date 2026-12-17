import { describe } from "../catalog/describe.ts";
import { isSettingKind, SCREEN_KINDS } from "../catalog/kinds.ts";
import {
  IDENTIFIER_KEY,
  collectIdentifiers,
  convertToIdentifier,
  createUniqueIdentifier,
  readIdentifier,
} from "./identifiers.ts";
import { isJsonList, isJsonObject, type Json } from "./json.ts";
import { updateMenuFile, type MenuFile } from "./menu-file.ts";
import type { Path } from "./path.ts";
import { PARTS_KEY } from "./structure.ts";
import { replaceSettingReferences } from "./setting-reference.ts";

const CODE_KEY = "code";

function renameInCanvas(parts: Json | undefined, from: string, to: string): Json | undefined {
  if (!isJsonList(parts)) return parts;
  return parts.map((part) =>
    isJsonObject(part) &&
    part["kind"] === "value" &&
    part["source"] === "setting" &&
    typeof part["setting"] === "string" &&
    part["setting"].toLowerCase() === from.toLowerCase()
      ? { ...part, setting: to }
      : part,
  );
}

function renameSetting(file: MenuFile, path: Path, from: string, to: string): MenuFile | null {
  const withIdentifier = updateMenuFile(file, [...path, IDENTIFIER_KEY], () => to);
  if (withIdentifier === null) return null;
  const withCode = updateMenuFile(withIdentifier, [CODE_KEY], (code) =>
    replaceSettingReferences(code, from, to),
  );
  return SCREEN_KINDS.reduce<MenuFile | null>(
    (current, { key }) =>
      current &&
      updateMenuFile(current, [key, PARTS_KEY], (parts) => renameInCanvas(parts, from, to)),
    withCode,
  );
}

function renameIdentifier(file: MenuFile, path: Path, name: string): MenuFile | null {
  const current = readIdentifier(file, path);
  const base = convertToIdentifier(name);
  if (current === null || base === null) return file;
  const taken = new Set(collectIdentifiers(file));
  taken.delete(current);
  const fresh = createUniqueIdentifier(base, taken);
  return fresh === current ? file : renameSetting(file, path, current, fresh);
}

export function rename(file: MenuFile, path: Path, name: string): MenuFile | null {
  const kind = describe(file, path);
  const nameKey = kind?.nameKey ?? null;
  if (kind === null || nameKey === null) return file;
  const named = updateMenuFile(file, path, (node) =>
    isJsonObject(node) ? { ...node, [nameKey]: name } : node,
  );
  if (named === null || !isSettingKind(kind)) return named;
  return renameIdentifier(named, path, name);
}
