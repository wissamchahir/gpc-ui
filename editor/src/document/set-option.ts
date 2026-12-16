import type { Json } from "./json.ts";
import { updateMenuFile, type MenuFile } from "./menu-file.ts";
import type { Path } from "./path.ts";

export const setOption = (
  file: MenuFile,
  path: Path,
  key: string,
  value: Json | undefined,
): MenuFile | null => updateMenuFile(file, [...path, key], () => value);
