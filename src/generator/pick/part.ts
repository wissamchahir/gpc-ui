import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import type { ResolvedMenu, ItemModel, ScreenModel } from "../resolve/model.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { findItemSlot } from "../items/slots.ts";
import { KIND_NUMBER } from "../items/kinds.ts";

function readPickChoice(
  item: ItemModel | null | undefined,
  first: ItemModel | null | undefined,
  property: string,
): ItemModel {
  const choice = item ?? first;
  if (choice === undefined || choice === null)
    throw new TypeError(`Cannot read properties of undefined (reading '${property}')`);
  return choice;
}

function readPickScreen(menu: ResolvedMenu, screen: ScreenModel) {
  return screen.kind === "pick" ? screen : menu.screens.find((other) => other.kind === "pick");
}

export const pickPart: LibraryPart = {
  name: "pick",
  file: "pick/library",
  screenKind: "pick",
  isUsed: (menu) => listScreensOfKind(menu, "pick").length > 0,
  buildHeader: (menu) => {
    const chosen = menu.screens.map((screen) =>
      screen.kind === "pick" ? menu.items[screen.first] : null,
    );
    const findChoiceItem = (item: ItemModel) =>
      menu.items.findIndex(
        (candidate) => candidate.kind === KIND_NUMBER.CHOICE && candidate.pick === item.setting,
      );
    const first = chosen.find((item) => item !== null && item !== undefined);
    return [
      "define HAS_PICK_SCREEN = 1;",
      buildByteArray(
        "PICK_SETTING",
        chosen.map((item) => {
          const choice = readPickChoice(item, first, "setting");
          return findItemSlot(menu.items, findChoiceItem(choice));
        }),
      ),
      buildByteArray(
        "PICK_OPTION",
        chosen.map((item) => readPickChoice(item, first, "optionStart").optionStart),
      ),
      buildByteArray(
        "PICK_ITEM",
        menu.screens.map((screen) => {
          const pick = readPickScreen(menu, screen);
          if (!pick) throw new TypeError("Cannot read properties of undefined (reading 'first')");
          return pick.first;
        }),
      ),
      buildByteArray(
        "PICK_COUNT",
        menu.screens.map((screen) => {
          const pick = readPickScreen(menu, screen);
          if (!pick) throw new TypeError("Cannot read properties of undefined (reading 'count')");
          return pick.count;
        }),
      ),
    ];
  },
  placeholders: [
    { kind: "define", name: "HAS_PICK_SCREEN" },
    { kind: "function", name: "scroll_pick_screen" },
  ],
};
