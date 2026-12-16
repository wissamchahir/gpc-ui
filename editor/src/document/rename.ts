import { describe } from "../catalog/describe.ts";
import { isSettingKind } from "../catalog/kinds.ts";
import { collectIdentifiers, convertToIdentifier, createUniqueIdentifier } from "./identifiers.ts";
import { isJsonList, isJsonObject, type Json } from "./json.ts";
import { keepMenuFile } from "./insert.ts";
import type { MenuFile } from "./menu-file.ts";
import { readAt, updateAt, type Path } from "./path.ts";

const escapeForPattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function renameInCode(code: Json | undefined, from: string, to: string): Json | undefined {
  const pattern = new RegExp(
    `setting\\[(\\s*)${escapeForPattern(from.toUpperCase())}(\\s*)\\]`,
    "g",
  );
  const replacement = `setting[$1${to.toUpperCase()}$2]`;
  if (typeof code === "string") return code.replace(pattern, replacement);
  if (isJsonList(code))
    return code.map((line) =>
      typeof line === "string" ? line.replace(pattern, replacement) : line,
    );
  return code;
}

function renameInStatus(status: Json | undefined, from: string, to: string): Json | undefined {
  if (!isJsonObject(status)) return status;
  const shown = status["show"];
  if (!isJsonList(shown)) return status;
  return { ...status, show: shown.map((identifier) => (identifier === from ? to : identifier)) };
}

function renameSetting(file: MenuFile, path: Path, from: string, to: string): MenuFile {
  const withIdentifier = updateAt(file, [...path, "id"], () => to);
  const withCode = updateAt(withIdentifier, ["code"], (code) => renameInCode(code, from, to));
  const withStatus = updateAt(withCode, ["status"], (status) => renameInStatus(status, from, to));
  return keepMenuFile(file, withStatus);
}

function readIdentifier(file: MenuFile, path: Path): string | null {
  const node = readAt(file, path);
  const identifier = isJsonObject(node) ? node["id"] : undefined;
  return typeof identifier === "string" ? identifier : null;
}

export function rename(file: MenuFile, path: Path, name: string): MenuFile {
  const kind = describe(file, path);
  const nameKey = kind?.nameKey ?? null;
  if (kind === null || nameKey === null) return file;
  const named = keepMenuFile(
    file,
    updateAt(file, path, (node) => (isJsonObject(node) ? { ...node, [nameKey]: name } : node)),
  );
  const current = readIdentifier(named, path);
  const base = convertToIdentifier(name);
  if (!isSettingKind(kind) || current === null || base === null) return named;
  const taken = new Set(collectIdentifiers(named));
  taken.delete(current);
  const fresh = createUniqueIdentifier(base, taken);
  return fresh === current ? named : renameSetting(named, path, current, fresh);
}

export const setOption = (
  file: MenuFile,
  path: Path,
  key: string,
  value: Json | undefined,
): MenuFile =>
  keepMenuFile(
    file,
    updateAt(file, [...path, key], () => value),
  );
