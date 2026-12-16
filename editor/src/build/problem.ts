import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import { findByName } from "../screen/find-by-name.ts";

export type Problem = { readonly text: string; readonly path: Path | null };

const LIST_MARKER = /^- /;
const QUOTED_NAME = /"([^"]+)"/;

export function parseProblem(file: MenuFile, line: string): Problem {
  const text = line.replace(LIST_MARKER, "");
  const name = QUOTED_NAME.exec(text)?.[1];
  return { text, path: name === undefined ? null : findByName(file, name) };
}
