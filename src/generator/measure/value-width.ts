import type { ResolvedMenu, ItemModel, ScreenModel } from "../resolve/model.ts";
import { KINDS } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { countMeterCells } from "../gauge/meter.ts";

const SWITCH_VALUE_CHARACTERS = 3;
const SUBMENU_CHARACTERS = 1;
const RANGE_SEPARATOR_CHARACTERS = 1;
const MAXIMUM_NARROW_OPTION_COUNT = 9;
const NARROW_SEVERAL_CHARACTERS = 4;
const WIDE_SEVERAL_CHARACTERS = 5;

type ValueDisplay =
  | { readonly kind: "row"; readonly screen: ScreenModel }
  | {
      readonly kind: "panel";
    }
  | { readonly kind: "toast" };

function measureNumber(item: ItemModel, display: ValueDisplay): number {
  if (display.kind === "panel") return String(item.maximum).length;
  const minimumDigits = item.decimals + 1;
  const measureDigits = (value: number) => Math.max(String(Math.abs(value)).length, minimumDigits);
  const digits =
    display.kind === "toast"
      ? Math.max(measureDigits(item.minimum), measureDigits(item.maximum)) +
        encodeFlag(item.minimum < 0)
      : Math.max(
          measureDigits(item.minimum) + encodeFlag(item.minimum < 0),
          measureDigits(item.maximum) + encodeFlag(item.maximum < 0),
        );
  return digits + encodeFlag(item.decimals > 0) + item.unit.length;
}

function readSettingOptions(item: ItemModel): readonly string[] {
  const { setting } = item;
  if (setting === null) throw new TypeError("Cannot read properties of null (reading 'options')");
  return setting.options;
}

function readChoiceOptions(menu: ResolvedMenu, item: ItemModel, display: ValueDisplay) {
  return display.kind === "row"
    ? readSettingOptions(item)
    : menu.options.slice(item.optionStart, item.optionStart + item.maximum + 1);
}

type RowDisplay = Extract<ValueDisplay, { readonly kind: "row" }>;

type Kind = (typeof KINDS)[number];

const countLongestText = (texts: readonly string[]) =>
  Math.max(...texts.map((text) => text.length));

function countKindCharacters(
  menu: ResolvedMenu,
  item: ItemModel,
  display: RowDisplay,
  kind: Kind | undefined,
): number {
  switch (kind) {
    case "INFO_SWITCH":
    case "PICK":
      return SWITCH_VALUE_CHARACTERS;
    case "NUMBER":
    case "INFO_NUMBER":
      return measureNumber(item, display);
    case "SEGMENTS":
      return countLongestText(readChoiceOptions(menu, item, display));
    case "SUBMENU":
      return SUBMENU_CHARACTERS;
    case "METER":
    case "BAR":
    case "TRACE":
      return countMeterCells(display.screen);
    case "SEVERAL":
      return readSettingOptions(item).length > MAXIMUM_NARROW_OPTION_COUNT
        ? WIDE_SEVERAL_CHARACTERS
        : NARROW_SEVERAL_CHARACTERS;
    case "RANGE":
      return 2 * String(item.maximum).length + RANGE_SEPARATOR_CHARACTERS;
    case "SWITCH":
    case "CHOICE":
    case "PROFILE":
    case "BUTTON":
    case "CHOOSE":
    case "FOLD":
    case "HEADER":
    case "INFO":
    case "OPTION":
    case "RADIO":
    case "SPACE":
    case undefined:
      return 0;
    default: {
      const unhandledKind: never = kind;
      throw new Error(`Unknown kind ${String(unhandledKind)}`);
    }
  }
}

export function countValueCharacters(
  menu: ResolvedMenu,
  item: ItemModel,
  display: ValueDisplay,
): number {
  const kind = KINDS[display.kind === "row" ? item.shape || item.kind : item.kind];
  if (kind === "SWITCH") return SWITCH_VALUE_CHARACTERS;
  if (kind === "CHOICE") return countLongestText(readChoiceOptions(menu, item, display));
  if (display.kind === "panel") return measureNumber(item, display);
  if (kind === "PROFILE")
    return Math.max(0, ...(menu.save?.profileNames ?? []).map((text) => text.length));
  if (display.kind === "toast") return measureNumber(item, display);
  return countKindCharacters(menu, item, display, kind);
}
