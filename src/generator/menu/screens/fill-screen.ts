import { checkTextLength } from "../validation/text-length.ts";
import { flattenGroups, locateGroupItems } from "./groups.ts";
import type { Path } from "../problem.ts";
import { readActionItem } from "../../action/reader.ts";
import { readChoiceItem } from "../../choice/reader.ts";
import { readSeveralItem } from "../../several/reader.ts";
import type { Item } from "../schema/items.ts";
import { readGaugeItem } from "../../gauge/reader.ts";
import { readProgressItem } from "../../progress/reader.ts";
import { readSpinnerItem } from "../../spinner/reader.ts";
import { LINE_CHARACTERS } from "../limits.ts";
import { readHeaderItem } from "../../heading/reader.ts";
import { readInfoItem } from "../../info/reader.ts";
import { readProfileItem } from "../../profiles/row/read.ts";
import { readMenuItem } from "../../list/reader.ts";
import { readPanelItem } from "../../panel/reader.ts";
import { readProfilesItem } from "../../profiles/reader.ts";
import { readStepsItem } from "../../steps/reader.ts";
import { readTabsItem } from "../../tabs/reader.ts";
import { readGraphItem } from "../../graph/reader.ts";
import { readPictureItem } from "../../picture/reader.ts";
import { readTextItem } from "../../text/reader.ts";
import type { Screen } from "../model.ts";
import type { Reader, ScreenSlot } from "../reader.ts";
import { readRowExtras } from "../row/extras.ts";
import { readNumberItem } from "../../number/reader.ts";
import { readRangeItem } from "../../range/reader.ts";
import { readSwitchItem } from "../../switch/reader.ts";
import { checkText, flattenLines, layoutText } from "../measure/text.ts";
import { MENU_ITEMS_MESSAGE } from "../schema/no-items.ts";

const ROOT_KEY = "menu";

export function fillScreen(
  reader: Reader,
  entry: {
    items?: Item[] | undefined;
    body?: string | undefined;
    where: Path;
    slot: ScreenSlot;
  },
): void {
  const { reportProblem, say } = reader;
  const { screen } = entry.slot;
  const isGrid = screen.kind === "grid";
  const isCarousel = screen.kind === "carousel";
  const isRoot = entry.where.length === 1 && entry.where[0] === ROOT_KEY;
  const titlePath = [...entry.where, "title"];
  if (!isRoot || screen.title !== "") checkText(screen.title, titlePath, reportProblem);
  checkTextLength(screen.title, titlePath, LINE_CHARACTERS, reportProblem);

  if (entry.body !== undefined) {
    const body = say(entry.body);
    const bodyPath = [...entry.where, "body"];
    checkText(flattenLines(body), bodyPath, reportProblem);
    Object.assign(
      screen,
      layoutText(body, "left", (message) => reportProblem(bodyPath, message)),
    );
    return;
  }

  const given = entry.items ?? [];
  flattenGroups(given);
  const located = locateGroupItems(given, [...entry.where, "items"]);
  if (located.length === 0 && !isRoot) reportProblem(entry.where, MENU_ITEMS_MESSAGE);
  located.forEach(({ item, path: where }) => {
    const before = screen.rows.length;
    readItem(reader, item, screen, where);
    readRowExtras(reader, item, screen, before, where, isGrid, isCarousel);
  });
}

function readItem(reader: Reader, item: Item, screen: Screen, where: Path): void {
  if ("table" in item || "dashboard" in item) readPanelItem(reader, item, screen, where);
  else if ("steps" in item) readStepsItem(reader, item, screen, where);
  else if ("menu" in item) readMenuItem(reader, item, screen, where);
  else if ("tabs" in item) readTabsItem(reader, item, screen, where);
  else if ("text" in item) readTextItem(reader, item, screen, where);
  else if ("picture" in item) readPictureItem(reader, item, screen, where);
  else if ("graph" in item) readGraphItem(reader, item, screen, where);
  else if ("gauge" in item) readGaugeItem(reader, item, screen, where);
  else if ("progress" in item) readProgressItem(reader, item, screen, where);
  else if ("spinner" in item) readSpinnerItem(reader, item, screen, where);
  else if ("header" in item) readHeaderItem(reader, item, screen, where);
  else if ("info" in item) readInfoItem(reader, item, screen, where);
  else if ("profiles" in item) readProfilesItem(reader, item, screen, where);
  else if ("profile" in item) readProfileItem(reader, item, screen, where);
  else if ("switch" in item) readSwitchItem(reader, item, screen, where);
  else if ("number" in item) readNumberItem(reader, item, screen, where);
  else if ("range" in item) readRangeItem(reader, item, screen, where);
  else if ("choice" in item) readChoiceItem(reader, item, screen, where);
  else if ("multiple" in item) readSeveralItem(reader, item, screen, where);
  else if ("action" in item) readActionItem(reader, item, screen, where);
  else {
    const unreachable: never = item;
    return unreachable;
  }
}
