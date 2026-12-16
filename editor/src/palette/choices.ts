import { describe, readName } from "../catalog/describe.ts";
import { ITEM_GROUPS, ITEM_KINDS, SCREEN_KINDS } from "../catalog/kinds.ts";
import type { EditorAction } from "../document/editor.ts";
import {
  findInsertionPoint,
  insertItem,
  insertScreen,
  type Insertion,
} from "../document/insert.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";

export type AddAction = Extract<EditorAction, { kind: "add-screen" } | { kind: "add-item" }>;

export type Choice = {
  readonly value: string;
  readonly label: string;
  readonly group: string;
  readonly action: AddAction;
};

export type ChoiceGroup = { readonly value: string; readonly items: readonly Choice[] };

const ROOT_NAME = "Menu";
const SCREENS_GROUP = "Screens";
const PAGES_GROUP = "Pages";

export function describeTarget(file: MenuFile, selected: Path | null): string {
  const owner = findInsertionPoint(file, selected).container.slice(0, -1);
  const kind = describe(file, owner);
  if (kind === null || kind.key === "root") return ROOT_NAME;
  const name = readName(file, owner);
  return name === "" ? kind.label : name;
}

export function listChoiceGroups(file: MenuFile, selected: Path | null): readonly ChoiceGroup[] {
  const point = findInsertionPoint(file, selected);
  const ownerKind = describe(file, point.container.slice(0, -1));
  if (ownerKind?.key === "tabs")
    return [
      {
        value: PAGES_GROUP,
        items: [
          {
            value: "page",
            label: "Page",
            group: PAGES_GROUP,
            action: { kind: "add-item", key: "page", point },
          },
        ],
      },
    ];
  const itemGroups = ITEM_GROUPS.map((group) => ({
    value: group,
    items: ITEM_KINDS.filter((kind) => kind.group === group).map((kind) => ({
      value: kind.key,
      label: kind.label,
      group,
      action: { kind: "add-item", key: kind.key, point } satisfies AddAction,
    })),
  }));
  const screens = SCREEN_KINDS.filter((kind) => file[kind.key] === undefined).map((kind) => ({
    value: kind.key,
    label: kind.label,
    group: SCREENS_GROUP,
    action: { kind: "add-screen", key: kind.key } satisfies AddAction,
  }));
  return screens.length === 0
    ? itemGroups
    : [...itemGroups, { value: SCREENS_GROUP, items: screens }];
}

export function previewAction(file: MenuFile, action: AddAction): Insertion {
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

export const matchChoice = (choice: Choice, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  return (
    choice.label.toLowerCase().includes(needle) || choice.group.toLowerCase().startsWith(needle)
  );
};
