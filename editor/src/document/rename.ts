import { describe } from "../catalog/describe.ts";
import { isSettingKind } from "../catalog/kinds.ts";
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
import { replaceSettingReferences } from "./setting-reference.ts";

const CODE_KEY = "code";
const STATUS_KEY = "status";
const SHOW_KEY = "show";

function renameInStatus(status: Json | undefined, from: string, to: string): Json | undefined {
  if (!isJsonObject(status)) return status;
  const shown = status[SHOW_KEY];
  if (!isJsonList(shown)) return status;
  return {
    ...status,
    [SHOW_KEY]: shown.map((identifier) => (identifier === from ? to : identifier)),
  };
}

function renameSetting(file: MenuFile, path: Path, from: string, to: string): MenuFile | null {
  const withIdentifier = updateMenuFile(file, [...path, IDENTIFIER_KEY], () => to);
  if (withIdentifier === null) return null;
  const withCode = updateMenuFile(withIdentifier, [CODE_KEY], (code) =>
    replaceSettingReferences(code, from, to),
  );
  if (withCode === null) return null;
  return updateMenuFile(withCode, [STATUS_KEY], (status) => renameInStatus(status, from, to));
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
