import { insertPart } from "../canvas/insert.ts";
import { describe } from "../catalog/describe.ts";
import type { Insertion } from "../document/insert.ts";
import { insertItem } from "../document/insert.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import { ITEMS_KEY, PAGES_KEY } from "../document/structure.ts";
import type { AddAction, Choice } from "./choices.ts";

export type Preview = { readonly label: string; readonly file: MenuFile; readonly path: Path };

const FIRST = 0;

function insertAction(file: MenuFile, action: AddAction): Insertion | null {
  switch (action.kind) {
    case "add-part":
      return insertPart(file, action.screen, action.key);
    case "add-item":
      return insertItem(file, action.key, action.point);
    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}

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
  const insertion = insertAction(file, choice.action);
  if (insertion === null) return null;
  return { label: choice.label, file: insertion.file, path: findFirstChild(insertion) };
}
