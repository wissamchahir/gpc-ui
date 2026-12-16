import { ensureIdentifier } from "./ensure-identifier.ts";
import { readIdentifier } from "./identifiers.ts";
import { updateMenuFile, type MenuFile } from "./menu-file.ts";
import type { Path } from "./path.ts";

export function setReference(
  file: MenuFile,
  path: Path,
  key: string,
  target: Path | null,
): MenuFile | null {
  if (target === null) return updateMenuFile(file, [...path, key], () => undefined);
  const identified = ensureIdentifier(file, target);
  const identifier = identified === null ? null : readIdentifier(identified, target);
  if (identified === null || identifier === null) return null;
  return updateMenuFile(identified, [...path, key], () => identifier);
}
