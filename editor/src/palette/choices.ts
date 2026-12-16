import { describe } from "../catalog/describe.ts";
import { ITEM_GROUPS, ITEM_KINDS, SCREENS_GROUP, SCREEN_KINDS } from "../catalog/kinds.ts";
import type { EditorAction } from "../document/editor.ts";
import { findInsertionPoint, type InsertionPoint } from "../document/insert.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import { TABS_KEY } from "../document/structure.ts";

export type AddAction = Extract<EditorAction, { kind: "add-screen" } | { kind: "add-item" }>;

export type Choice = {
  readonly value: string;
  readonly label: string;
  readonly group: string;
  readonly action: AddAction;
};

export type ChoiceGroup = { readonly value: string; readonly items: readonly Choice[] };

const PAGES_GROUP = "Pages";

const listPageGroups = (point: InsertionPoint): readonly ChoiceGroup[] => [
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

const listItemGroups = (point: InsertionPoint): readonly ChoiceGroup[] =>
  ITEM_GROUPS.map((group) => ({
    value: group,
    items: ITEM_KINDS.filter((kind) => kind.group === group).map((kind) => ({
      value: kind.key,
      label: kind.label,
      group,
      action: { kind: "add-item", key: kind.key, point } satisfies AddAction,
    })),
  }));

const listScreenChoices = (file: MenuFile): readonly Choice[] =>
  SCREEN_KINDS.filter((kind) => file[kind.key] === undefined).map((kind) => ({
    value: kind.key,
    label: kind.label,
    group: SCREENS_GROUP,
    action: { kind: "add-screen", key: kind.key } satisfies AddAction,
  }));

export function listChoiceGroups(file: MenuFile, selected: Path | null): readonly ChoiceGroup[] {
  const point = findInsertionPoint(file, selected);
  const ownerKind = describe(file, point.container.slice(0, -1));
  if (ownerKind?.key === TABS_KEY) return listPageGroups(point);
  const screens = listScreenChoices(file);
  const itemGroups = listItemGroups(point);
  return screens.length === 0
    ? itemGroups
    : [...itemGroups, { value: SCREENS_GROUP, items: screens }];
}
