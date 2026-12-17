import { describe } from "../catalog/describe.ts";
import type { Insertion } from "../document/insert.ts";
import { insertItem } from "../document/insert.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import { ITEMS_KEY, PAGES_KEY } from "../document/structure.ts";
import type { Choice } from "./choices.ts";

export type Preview = { readonly label: string; readonly file: MenuFile; readonly path: Path };

const FIRST = 0;

function findFirstChild({ file, path }: Insertion): Path {
  const childrenKey = describe(file, path)?.childrenKey;
  switch (childrenKey) {
    case ITEMS_KEY:
      return [...path, ITEMS_KEY, FIRST];
    case PAGES_KEY:
      return [...path, PAGES_KEY, FIRST, ITEMS_KEY, FIRST];
    case null:
    case undefined:
      return path;
    default: {
      const unhandled: never = childrenKey;
      return unhandled;
    }
  }
}

export function createPreview(file: MenuFile, choice: Choice): Preview | null {
  const insertion = insertItem(file, choice.action.key, choice.action.point);
  if (insertion === null) return null;
  return { label: choice.label, file: insertion.file, path: findFirstChild(insertion) };
}
