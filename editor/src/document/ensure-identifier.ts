import { describe, readName } from "../catalog/describe.ts";
import {
  IDENTIFIER_KEY,
  collectIdentifiers,
  createNamedIdentifier,
  readIdentifier,
} from "./identifiers.ts";
import { isJsonObject } from "./json.ts";
import { updateMenuFile, type MenuFile } from "./menu-file.ts";
import { readAt, type Path } from "./path.ts";

const FALLBACK_IDENTIFIER = "screen";

export function ensureIdentifier(file: MenuFile, path: Path): MenuFile | null {
  if (!isJsonObject(readAt(file, path))) return null;
  if (readIdentifier(file, path) !== null) return file;
  const fallback = describe(file, path)?.key ?? FALLBACK_IDENTIFIER;
  const identifier = createNamedIdentifier(
    readName(file, path),
    fallback,
    collectIdentifiers(file),
  );
  return updateMenuFile(file, [...path, IDENTIFIER_KEY], () => identifier);
}
