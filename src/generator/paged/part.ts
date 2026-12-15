import type { ResolvedMenu, ScreenModel } from "../resolve/model.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import type { LibraryPart } from "../library/part.ts";
import { findOption } from "../options/catalog.ts";
import { FONT_CELL, formatNumber } from "../menu/measure/geometry.ts";
import { OLED_WIDTH } from "../../simulator/display/oled.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { listSwitchWords } from "../switch/words.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";

const TEXT_GAP = 4;

const readPagedOption = (screen: ScreenModel, property: string) => {
  const definition = findOption("paged", property);
  return definition === undefined ? 0 : (screen.look.get(definition) ?? 0);
};

function collectTexts(menu: ResolvedMenu) {
  const cells = menu.items.map(() => "");
  const labels = menu.items.map(() => "");
  const hints = menu.items.map(() => "");
  const lows = menu.items.map(() => "");
  const highs = menu.items.map(() => "");
  for (const screen of listScreensOfKind(menu, "paged")) {
    const owner = screen.source ?? (menu.screens.indexOf(screen) === 0 ? menu.file.menu : {});
    const pageLabel = "pageLabel" in owner ? owner["pageLabel"] : undefined;
    const room = OLED_WIDTH - 2 * readPagedOption(screen, "border") - TEXT_GAP;
    const hasTwoCells = readPagedOption(screen, "header") === 0;
    const pageItems = menu.items.slice(screen.first, screen.first + screen.count);
    for (const [row, item] of pageItems.entries()) {
      const index = screen.first + row;
      const cell =
        typeof pageLabel === "string" ? `${pageLabel}${row + 1}` : `${row + 1}/${screen.count}`;
      cells[index] = cell;
      const labelRoom = hasTwoCells
        ? room - cell.length * FONT_CELL.small.width - TEXT_GAP - 1
        : room;
      labels[index] = (item.fullLabel || item.label).slice(
        0,
        Math.max(0, Math.floor(labelRoom / FONT_CELL.small.width)),
      );
      hints[index] = (item.hint || `< > ${menu.model.words.hints.change}`).slice(
        0,
        Math.floor(room / FONT_CELL.small.width),
      );
      if (item.kind === KIND_NUMBER.NUMBER) {
        lows[index] = formatNumber(item.minimum, item.decimals);
        highs[index] = formatNumber(item.maximum, item.decimals);
      }
    }
  }
  return { cells, labels, hints, lows, highs };
}

export const pagedPart: LibraryPart = {
  name: "paged",
  file: "paged/library",
  screenKind: "paged",
  isUsed: (menu) => listScreensOfKind(menu, "paged").length > 0,
  buildHeader: (menu) => {
    const { cells, labels, hints, lows, highs } = collectTexts(menu);
    const kinds = new Set(
      listScreensOfKind(menu, "paged").flatMap((screen) =>
        menu.items.slice(screen.first, screen.first + screen.count).map((item) => item.kind),
      ),
    );
    return [
      `define PAGED_SWITCHES = ${encodeFlag(kinds.has(KIND_NUMBER.SWITCH))};`,
      `define PAGED_CHOICES = ${encodeFlag(kinds.has(KIND_NUMBER.CHOICE))};`,
      `define PAGED_NUMBERS = ${encodeFlag(kinds.has(KIND_NUMBER.NUMBER))};`,
      ...buildTextArrays("PAGED_HEADER_CELL", "PAGED_HEADER_CELL_LENGTH", cells),
      ...buildTextArrays("PAGED_HEADER_LABEL", "PAGED_HEADER_LABEL_LENGTH", labels),
      ...buildTextArrays("PAGED_HINT", "PAGED_HINT_LENGTH", hints),
      ...buildTextArrays("PAGED_LOW", "PAGED_LOW_LENGTH", lows),
      ...buildTextArrays("PAGED_HIGH", "PAGED_HIGH_LENGTH", highs),
      ...buildTextArrays("PAGED_SWITCH", "PAGED_SWITCH_LENGTH", listSwitchWords(menu)),
    ];
  },
  placeholders: [],
};
