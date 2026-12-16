import type { Insertion } from "../document/insert.ts";
import { insertItem, insertScreen } from "../document/insert.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { AddAction, Choice } from "./choices.ts";

export type Preview = { readonly label: string; readonly insertion: Insertion };

function insertAction(file: MenuFile, action: AddAction): Insertion | null {
  switch (action.kind) {
    case "add-screen":
      return insertScreen(file, action.key);
    case "add-item":
      return insertItem(file, action.key, action.point);
    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}

export function createPreview(file: MenuFile, choice: Choice): Preview | null {
  const insertion = insertAction(file, choice.action);
  return insertion === null ? null : { label: choice.label, insertion };
}
