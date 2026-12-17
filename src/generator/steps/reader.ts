import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader, ScreenSlot } from "../menu/reader.ts";
import { buildPlainLine, addFinish } from "../action/finish.ts";
import { FONT_CELL } from "../menu/measure/geometry.ts";
import { LINE_CHARACTERS, STEP_LINES } from "../menu/limits.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import {
  checkText,
  describeTooLong,
  flattenLines,
  measureOverflow,
  wrap,
} from "../menu/measure/text.ts";
import type { Path } from "../menu/problem.ts";

export function readStepsItem(
  reader: Reader,
  item: ItemOf<"steps">,
  screen: Screen,
  where: Path,
): void {
  const target = addSteps(reader, item, where);
  addOpenRow(reader, screen, {
    label: item.steps,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "steps"],
  });
}

const TITLE_BAR_ROOM = 97;

const PAGE_MARK_WIDTH = 5;

const MINIMUM_PAGE_MARKS = 2;

function addSteps(reader: Reader, item: ItemOf<"steps">, where: Path): ScreenSlot {
  const { reportProblem, say } = reader;
  const label = item.steps;
  const title = readScreenTitle(item, label);
  const target = addReservedScreen(reader, title, "steps", where);
  const given = item.pages;
  const room = Math.floor(
    (TITLE_BAR_ROOM - PAGE_MARK_WIDTH * Math.max(given.length, MINIMUM_PAGE_MARKS)) /
      FONT_CELL.small.width,
  );
  const { screen } = target;
  given.forEach((page, position) => {
    const pageWhere = [...where, "pages", position];
    const pageTitle = say(page.title);
    const body = say(page.body);
    checkText(pageTitle, [...pageWhere, "title"], reportProblem);
    if (pageTitle.length > room)
      reportProblem(
        [...pageWhere, "title"],
        describeTooLong(pageTitle, room, ` beside "2/${given.length}" in the title bar`),
        measureOverflow(pageTitle, room),
      );
    checkText(flattenLines(body), [...pageWhere, "body"], reportProblem);
    const lines = wrap(body, LINE_CHARACTERS);
    if (lines.length > STEP_LINES)
      reportProblem(
        [...pageWhere, "body"],
        `The text takes ${lines.length} lines, and a page holds ${STEP_LINES}. Shorten it.`,
      );
    screen.steps.push({ title: pageTitle, lines });
    screen.lines.push(...lines);
    screen.lineKinds.push(...lines.map(buildPlainLine));
  });
  screen.argument = addFinish(reader, item.do, 0, where);
  return target;
}
