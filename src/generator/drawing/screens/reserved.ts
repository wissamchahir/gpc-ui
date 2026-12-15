import { NO_CONDITION } from "../../menu/row/condition.ts";
import { resolveLook } from "../../options/catalog.ts";
import type { ItemModel } from "../../resolve/model.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import type { Walked } from "../../resolve/walk-screens.ts";
import type { ModelScreen, PickOwner, ReaderState } from "../state.ts";
import { LIST_SCREEN_KIND } from "../../screens/kinds.ts";

function readPickItems(
  screen: ModelScreen,
  walkedScreen: Walked,
  owner: PickOwner,
  kind: "CHOOSE" | "PICK",
): ItemModel[] {
  return screen.rows.map((entry) => ({
    ...owner.item,
    name: "",
    kind: KIND_NUMBER[kind],
    label: entry.label,
    hint: "",
    when: NO_CONDITION,
    whenHelp: "",
    setting: owner.item.pick,
    pick: null,
    target: 0,
    look: resolveLook("item", walkedScreen.chain),
    source: {},
    fold: 0,
    floor: 0,
  }));
}

function readReservedItems(
  screen: ModelScreen,
  walkedScreen: Walked,
  several: PickOwner | undefined,
  chosen: PickOwner | undefined,
): ItemModel[] {
  if (chosen) return readPickItems(screen, walkedScreen, chosen, "CHOOSE");
  if (several) return readPickItems(screen, walkedScreen, several, "PICK");
  return [];
}

export function readReservedScreen(
  state: ReaderState,
  walkedScreen: Walked,
  screenIndex: number,
  screen: ModelScreen,
) {
  const several = state.severals.get(screenIndex);
  const chosen = state.choices.get(screenIndex);
  const parentLook = resolveLook("screen", walkedScreen.chain);
  state.screens.push({
    title: screen.title,
    parent: walkedScreen.parent,
    returnRow: walkedScreen.returnRow,
    first: 0,
    count: several || chosen ? screen.rows.length : 0,
    look: parentLook,
    kind: chosen ? "pick" : LIST_SCREEN_KIND,
    lines: [],
    source: null,
    tab: -1,
  });
  state.grouped.push(readReservedItems(screen, walkedScreen, several, chosen));
}
