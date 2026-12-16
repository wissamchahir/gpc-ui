import type { Screen } from "../menu/model.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { checkTextLength } from "../menu/validation/text-length.ts";
import type { Page } from "../menu/schema/page.ts";
import { fillScreen } from "../menu/screens/fill-screen.ts";
import { PAGE_TITLE_CHARACTERS } from "../menu/limits.ts";
import { reserveScreen } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { TABS_PAGES_MESSAGE } from "./schema.ts";
import type { Path } from "../menu/problem.ts";

export function readTabsItem(
  reader: Reader,
  item: ItemOf<"tabs">,
  screen: Screen,
  where: Path,
): void {
  const label = item.tabs;
  const firstScreen = addTabs(reader, item.pages, where);
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: firstScreen,
    where,
    source: [...where, "tabs"],
  });
}

const MAXIMUM_TABS = 8;

export function addTabs(reader: Reader, pages: Page[], where: Path): number {
  const {
    reportProblem,
    content: { pages: pageEntries },
  } = reader;
  if (pages.length < 2) reportProblem([...where, "pages"], TABS_PAGES_MESSAGE);
  if (pages.length > MAXIMUM_TABS)
    reportProblem(
      [...where, "pages"],
      `Tabs fit ${MAXIMUM_TABS} pages at most, and this set has ${pages.length}. Take out pages.`,
    );
  const first = pageEntries.length;
  const filledPages = pages.map((page, position) => {
    const { title } = page;
    const titlePath = [...where, "pages", position, "title"];
    checkText(title, titlePath, reportProblem);
    checkTextLength(
      title,
      titlePath,
      PAGE_TITLE_CHARACTERS,
      reportProblem,
      " between the page marks",
    );
    const slot = reserveScreen(reader, title, [...where, "pages", position]);
    pageEntries.push({ screen: slot.index, first, last: first + pages.length - 1 });
    slot.screen.page = pageEntries.length - 1;
    return { page, slot };
  });
  filledPages.forEach(({ page, slot }, position) => {
    fillScreen(reader, { items: page.items, where: [...where, "pages", position], slot });
  });
  return filledPages[0]?.slot.index ?? 0;
}
