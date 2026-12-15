import { applyControls, buildControlsCode } from "../controls/read.ts";
import { readMenuLibrary } from "../library/core.ts";
import { inlineDisplayConstants } from "../library/inline-display-constants.ts";
import { LIBRARY_ANCHORS } from "../library/anchors.ts";
import { countMeterCells } from "../gauge/meter.ts";
import { buildLibraryPartCode } from "../library/code.ts";
import { findActionNumber } from "./actions.ts";
import { translateControllerButtons } from "../controls/buttons.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { hasValue, findItemSlot, listItemDefaults } from "../items/slots.ts";
import { KIND_NUMBER } from "../items/kinds.ts";

const SCREENS_METER_CELLS = "SCREENS_METER_CELLS[screen]";
const RESET_ACTION = findActionNumber("RESET");

function hasResetButton(menu: ResolvedMenu): boolean {
  return menu.items.some(
    (item) => item.kind === KIND_NUMBER.BUTTON && item.action === RESET_ACTION,
  );
}

function buildDefaultStores(menu: ResolvedMenu): string {
  const shouldRerun = hasResetButton(menu) || (menu.save?.profiles ?? 0) > 0;
  return menu.items
    .flatMap((item, index) =>
      hasValue(item)
        ? listItemDefaults(item).map((value, offset) =>
            value !== 0 || shouldRerun
              ? `setting[${findItemSlot(menu.items, index) + offset}] = ${value};`
              : "",
          )
        : [],
    )
    .filter(Boolean)
    .join(" ");
}

function buildMenuText(menu: ResolvedMenu, shouldStoreDefaults: boolean): string {
  const controlled = applyControls(readMenuLibrary(), menu.controls);
  const text =
    new Set(menu.screens.map(countMeterCells)).size > 1
      ? controlled.replaceAll(LIBRARY_ANCHORS.meterCells, SCREENS_METER_CELLS)
      : controlled;
  return shouldStoreDefaults
    ? text.replace(LIBRARY_ANCHORS.defaultLoop, buildDefaultStores(menu))
    : text;
}

export function linkLibrary(menu: ResolvedMenu, shouldStoreDefaults: boolean): string {
  return translateControllerButtons(
    inlineDisplayConstants(
      buildMenuText(menu, shouldStoreDefaults) +
        "\n" +
        applyControls(buildLibraryPartCode(menu), menu.controls) +
        buildControlsCode(menu.controls),
    ),
    menu.file["controller"],
  );
}
