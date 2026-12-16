import type { MenuAction } from "../design-system/context-menu/context-menu.tsx";
import { countSiblings } from "../document/arrange.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { lastIndexOf, type Path } from "../document/path.ts";

export type LayerCommands = {
  readonly rename: (() => void) | null;
  readonly duplicate: () => void;
  readonly move: (to: number) => void;
  readonly remove: (() => void) | null;
};

type ActionSource = Pick<MenuAction, "label" | "run" | "isDisabled">;

const createAction = (source: ActionSource): MenuAction => ({ ...source, tone: "default" });

function listMoveActions(
  file: MenuFile,
  path: Path,
  commands: LayerCommands,
): readonly MenuAction[] {
  const index = lastIndexOf(path);
  if (index === null) return [];
  const last = countSiblings(file, path) - 1;
  return [
    createAction({ label: "Duplicate", run: commands.duplicate, isDisabled: false }),
    createAction({
      label: "Move up",
      run: () => commands.move(index - 1),
      isDisabled: index === 0,
    }),
    createAction({
      label: "Move down",
      run: () => commands.move(index + 1),
      isDisabled: index >= last,
    }),
  ];
}

export function listLayerActions(
  file: MenuFile,
  path: Path,
  commands: LayerCommands,
): readonly MenuAction[] {
  const rename =
    commands.rename === null
      ? []
      : [createAction({ label: "Rename", run: commands.rename, isDisabled: false })];
  const remove: readonly MenuAction[] =
    commands.remove === null
      ? []
      : [{ label: "Delete", run: commands.remove, isDisabled: false, tone: "danger" }];
  return [...rename, ...listMoveActions(file, path, commands), ...remove];
}
