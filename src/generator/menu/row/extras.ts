import { ONLY_KINDS } from "../controls/device.ts";
import { joinQuoted } from "../../words/quoted-list.ts";
import type { Item } from "../schema/items.ts";
import { canGridHold } from "../../grid/reader.ts";
import { MAXIMUM_ICON_SIZE } from "../limits.ts";
import type { Row, Screen } from "../model.ts";
import type { Reader } from "../reader.ts";
import { isListedWhenHidden } from "../screens/style.ts";
import { CUSTOM_ICON_PREFIX, ICONS, ICON_SIZE, encodeCustomIcon, readIcon } from "./icons.ts";
import { checkHelpLength, checkText } from "../measure/text.ts";
import { ONLY_KINDS_MESSAGE } from "../schema/item/common.ts";

const INVERT_PREFIX = "!";

function buildHelpLineMessage(key: "whenHelp" | "onlyHelp"): string {
  return `"${key}" goes on the help line of a waiting row, so the menu needs "hidden": "dimmed" or "hidden": "strike"`;
}

type RowContext = {
  readonly reader: Reader;
  readonly item: Item;
  readonly row: Row;
  readonly where: string;
};

function readHelp({ reader, item, row, where }: RowContext, isGrid: boolean): void {
  if (item.help === undefined) return;
  const { reportProblem, say } = reader;
  const help = say(item.help);
  checkText(help, `${where} help`, reportProblem);
  checkHelpLength(help, `${where} help`, reportProblem);
  if (isGrid) reportProblem(where, "a grid has no help line; its label shows under the icons");
  if (row.kind !== "header") row.help = help;
}

function readWhen({ reader, item, row, where }: RowContext, follows: Row[]): void {
  const {
    reportProblem,
    say,
    style,
    references: { whens },
  } = reader;
  if (item.when !== undefined) {
    const condition = item.when;
    const isInverted = condition.startsWith(INVERT_PREFIX);
    whens.push({
      row,
      id: isInverted
        ? condition.slice(INVERT_PREFIX.length).trim().toLowerCase()
        : condition.trim().toLowerCase(),
      isInverted,
      where,
      whenHelp: item.whenHelp === undefined ? undefined : say(item.whenHelp),
      follows,
    });
  } else if (item.whenHelp !== undefined) {
    reportProblem(where, '"whenHelp" says why a row is waiting, so the row needs a "when"');
  }
  if (item.whenHelp !== undefined && !isListedWhenHidden(style))
    reportProblem(where, buildHelpLineMessage("whenHelp"));
}

function readOnly({ reader, item, row, where }: RowContext, follows: Row[]): void {
  const {
    reportProblem,
    say,
    style,
    references: { onlys },
  } = reader;
  if (item.only !== undefined) {
    const kind = item.only.trim().toLowerCase();
    if (ONLY_KINDS[kind] === undefined) reportProblem(where, ONLY_KINDS_MESSAGE);
    else if (item.when !== undefined)
      reportProblem(where, 'a row waits for one thing: give it "when" or "only", not both');
    else
      onlys.push({
        row,
        kind,
        where,
        follows,
        onlyHelp: item.onlyHelp === undefined ? undefined : say(item.onlyHelp),
      });
  } else if (item.onlyHelp !== undefined) {
    reportProblem(
      where,
      '"onlyHelp" says why a row is waiting for a controller, so the row needs an "only"',
    );
  }
  if (item.onlyHelp !== undefined && !isListedWhenHidden(style))
    reportProblem(where, buildHelpLineMessage("onlyHelp"));
}

function checkCanHold({ reader, row, where }: RowContext, container: "carousel" | "grid"): void {
  if (!canGridHold(row.kind))
    reader.reportProblem(
      where,
      `a ${container} holds items that open a screen or run an action; a setting, header or hold action belongs in a list`,
    );
}

function readGridIcon(context: RowContext): void {
  const { reader, item, row, where } = context;
  checkCanHold(context, "grid");
  if (item.icon === undefined)
    reader.reportProblem(
      where,
      `every item in a grid needs an "icon": rows of # and ., up to ${MAXIMUM_ICON_SIZE} by ${MAXIMUM_ICON_SIZE}`,
    );
  else row.icon = readIcon(reader, item.icon, where);
}

function readCarouselIcon(context: RowContext): void {
  const { reader, item, row, where } = context;
  checkCanHold(context, "carousel");
  if (item.icon !== undefined) row.icon = readIcon(reader, item.icon, where);
}

function readListIcon({ reader, item, row, where }: RowContext, screen: Screen): void {
  if (item.icon === undefined) return;
  const {
    reportProblem,
    content: { infos, symbols },
  } = reader;
  const name = Array.isArray(item.icon) ? encodeCustomIcon(item.icon) : item.icon;
  if (name === null)
    reportProblem(
      where,
      `"icon" drawn on a row is up to ${ICON_SIZE} rows of up to ${ICON_SIZE} # and . each`,
    );
  else if (!Object.hasOwn(ICONS, name) && !name.startsWith(CUSTOM_ICON_PREFIX))
    reportProblem(
      where,
      `"icon" on a row is one of ${joinQuoted(Object.keys(ICONS))}, or your own ${ICON_SIZE} by ${ICON_SIZE} rows of # and .`,
    );
  else if (row.kind === "header" || row.kind === "fold")
    reportProblem(where, "a heading has no icon");
  else if (row.kind === "hold")
    reportProblem(where, "a hold row draws its own label as it fills, so it has no icon");
  else if (row.kind === "info" && infos[row.argument]?.big)
    reportProblem(where, "a big info row has its label above its value, so it has no icon");
  else {
    if (!symbols.includes(name)) symbols.push(name);
    row.symbol = symbols.indexOf(name);
    screen.hasSymbols = true;
  }
}

export function readRowExtras(
  reader: Reader,
  item: Item,
  screen: Screen,
  rowIndex: number,
  where: string,
  isGrid: boolean,
  isCarousel = false,
): void {
  const row = screen.rows[rowIndex];
  if (row === undefined) return;
  const context = { reader, item, row, where };
  const follows = screen.rows.slice(rowIndex + 1).filter((other) => other.kind === "space");
  readHelp(context, isGrid);
  readWhen(context, follows);
  readOnly(context, follows);
  const isResult = "text" in item && item.look === "result";
  if (isCarousel) readCarouselIcon(context);
  else if (isGrid) readGridIcon(context);
  else if (!isResult) readListIcon(context, screen);
}
