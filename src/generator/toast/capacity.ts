import type { ResolvedMenu } from "../resolve/model.ts";
import { readUserCodeText } from "../generate/user-code.ts";
import { readFontWidth } from "../measure/font-metrics.ts";
import { readScreenOption } from "../screens/read.ts";
import { isSettingItem } from "../items/kinds.ts";
import { measureStyleBorder } from "../measure/style-border.ts";
import { countValueCharacters } from "../measure/value-width.ts";

const SHOW_VALUE_CALL = /\bshow_value\s*\(/;

export const hasSaveToast = (menu: ResolvedMenu) =>
  menu.save !== null &&
  (menu.save.settings.length > 0 || menu.model.saved.isSavedOnProfile) &&
  menu.model.saved.show !== "none";

export const hasPoppingValues = (menu: ResolvedMenu) =>
  SHOW_VALUE_CALL.test(readUserCodeText(menu.file.code));

export const listToastItems = (menu: ResolvedMenu) => menu.items.filter(isSettingItem);

export const countToastValueCharacters = (menu: ResolvedMenu) =>
  Math.max(
    0,
    ...listToastItems(menu).map((item) =>
      Math.max(item.fullLabel.length, countValueCharacters(menu, item, { kind: "toast" })),
    ),
  );

export const measureToastCapacity = (menu: ResolvedMenu) => {
  const capacities = menu.screens
    .filter(
      (screen) =>
        readScreenOption(screen, "message", "shown") &&
        readScreenOption(screen, "message", "width") > 0,
    )
    .map((screen) =>
      Math.floor(
        (readScreenOption(screen, "message", "width") -
          2 *
            (measureStyleBorder(
              (part, property) => readScreenOption(screen, part, property),
              "message",
            ) +
              readScreenOption(screen, "message", "padding"))) /
          readFontWidth(readScreenOption(screen, "message", "fontSize")),
      ),
    );
  return capacities.length ? Math.max(1, Math.min(...capacities)) : Infinity;
};
