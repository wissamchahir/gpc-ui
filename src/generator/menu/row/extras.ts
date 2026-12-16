import { ONLY_KINDS } from "../controls/device.ts";
import { formatQuotedList } from "../../words/quoted-list.ts";
import { mention } from "../mention.ts";
import type { Path } from "../problem.ts";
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

const HELP_LINE_MESSAGE = `This help only shows when ${mention("hidden")} is dimmed or strike. Change that setting.`;

type RowContext = {
  readonly reader: Reader;
  readonly item: Item;
  readonly row: Row;
  readonly where: Path;
};

function readHelp({ reader, item, row, where }: RowContext, isGrid: boolean): void {
  if (item.help === undefined) return;
  const { reportProblem, say } = reader;
  const help = say(item.help);
  const helpPath = [...where, "help"];
  checkText(help, helpPath, reportProblem);
  checkHelpLength(help, helpPath, reportProblem);
  if (isGrid) reportProblem(helpPath, "A grid has no help line. Take out the help.");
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
    reportProblem([...where, "whenHelp"], `This help needs a ${mention("when")}. Add one.`);
  }
  if (item.whenHelp !== undefined && !isListedWhenHidden(style))
    reportProblem([...where, "whenHelp"], HELP_LINE_MESSAGE);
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
    if (ONLY_KINDS[kind] === undefined) reportProblem([...where, "only"], ONLY_KINDS_MESSAGE);
    else if (item.when !== undefined)
      reportProblem(
        [...where, "only"],
        `A row waits for one thing. Take out ${mention("when")} or ${mention("only")}.`,
      );
    else
      onlys.push({
        row,
        kind,
        where,
        follows,
        onlyHelp: item.onlyHelp === undefined ? undefined : say(item.onlyHelp),
      });
  } else if (item.onlyHelp !== undefined) {
    reportProblem([...where, "onlyHelp"], `This help needs an ${mention("only")}. Add one.`);
  }
  if (item.onlyHelp !== undefined && !isListedWhenHidden(style))
    reportProblem([...where, "onlyHelp"], HELP_LINE_MESSAGE);
}

function checkCanHold({ reader, row, where }: RowContext, container: "carousel" | "grid"): void {
  if (!canGridHold(row.kind))
    reader.reportProblem(
      where,
      `A ${container} only holds items that open a screen or run an action. Move this item to a list.`,
    );
}

function readGridIcon(context: RowContext): void {
  const { reader, item, row, where } = context;
  checkCanHold(context, "grid");
  if (item.icon === undefined)
    reader.reportProblem(
      where,
      `Every item in a grid needs an icon, up to ${MAXIMUM_ICON_SIZE} by ${MAXIMUM_ICON_SIZE}. Add one.`,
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
  const iconPath = [...where, "icon"];
  if (name === null)
    reportProblem(
      iconPath,
      `Draw the icon with up to ${ICON_SIZE} rows of up to ${ICON_SIZE} characters, using # for a lit pixel and . for a dark one.`,
    );
  else if (!Object.hasOwn(ICONS, name) && !name.startsWith(CUSTOM_ICON_PREFIX))
    reportProblem(
      iconPath,
      `There's no icon called "${name}". Pick one of ${formatQuotedList(Object.keys(ICONS))}, or draw your own.`,
    );
  else if (row.kind === "header" || row.kind === "fold")
    reportProblem(iconPath, "A heading has no icon. Take out the icon.");
  else if (row.kind === "hold")
    reportProblem(
      iconPath,
      "A hold row draws its own label, so it has no icon. Take out the icon.",
    );
  else if (row.kind === "info" && infos[row.argument]?.big)
    reportProblem(
      iconPath,
      "A big info row shows its label above its value, so it has no icon. Take out the icon.",
    );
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
  where: Path,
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
