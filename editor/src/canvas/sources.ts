import type { Sources } from "gpc-ui/generator/canvas/value.ts";
import { MenuError } from "gpc-ui/generator/menu/error.ts";
import { readMenuFile } from "gpc-ui/generator/menu/read.ts";
import { parseOptions } from "gpc-ui/generator/resolve/parse-options.ts";
import { removeIgnoredOptions } from "gpc-ui/generator/resolve/remove/ignored-options.ts";
import { findScreenKind } from "../catalog/kinds.ts";
import { EMPTY_FILE, type MenuFile } from "../document/menu-file.ts";

export function readSources(file: MenuFile): Sources {
  const options = Object.fromEntries(Object.entries(file).filter(([key]) => !findScreenKind(key)));
  try {
    return readMenuFile(parseOptions(removeIgnoredOptions(options)), true);
  } catch (error) {
    if (!(error instanceof MenuError)) throw error;
    const name = file["name"];
    return {
      name: typeof name === "string" && name ? name : String(EMPTY_FILE["name"]),
      profiles: null,
      settings: [],
    };
  }
}
