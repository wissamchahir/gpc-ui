import { readFontHeight, readFontWidth } from "../measure/font-metrics.ts";
import { FONTS } from "../../simulator/display/font.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";
import type { ResolvedMenu, ItemModel, ScreenModel } from "../resolve/model.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { ANCHOR_COLUMN_COUNT } from "../measure/anchor-columns.ts";
import { DEFAULT_CELL_SPAN } from "../measure/cell-span.ts";
import { countPanelCharacters } from "../panel/characters.ts";
import { pickGivenSize } from "../measure/given-size.ts";
import { readMenuName } from "../lookup/menu-name.ts";
import { isTabbedScreen } from "../screens/read.ts";
import { TITLE_POSITIONS, MORE_ARROWS_POSITIONS, SELECTOR_LOOKS } from "../options/catalog.ts";
import { MORE_ARROW_WIDTH, MORE_ARROW_HEIGHT } from "../more-arrows/part.ts";
import { readSteps } from "../steps/pages.ts";
import { wrap } from "../menu/measure/text.ts";
import { countTextCharacters } from "../measure/text-width.ts";
import { isTitlePositionVertical } from "../screens/title-position.ts";
import { SELECTOR_ARROW_ROOM } from "../menu/limits.ts";
import { readWelcomeFooter } from "../welcome/footer.ts";
import { readWelcomeTitle } from "../welcome/title.ts";
import type { RowOffsets } from "./row.ts";
import type { readPanelData } from "../panel/data.ts";
import { hasPoppingValues, listToastItems } from "../toast/capacity.ts";
import { isFirstScreen } from "./first-screen.ts";
import { fitScreenRows } from "./rows.ts";
import { buildScreenLayout } from "./layout.ts";
import type { ScreenLayout } from "./layout.ts";
import { DASHBOARD_SCREEN_KIND, TABLE_SCREEN_KIND } from "../screens/kinds.ts";

const SMALL_FONT = FONTS[0];
const LARGE_FONT = FONTS[2];
const DIGITS_GAP = 2;
const DIGITS_SMALL_ROWS = 2;
const DIGITS_HEIGHT = LARGE_FONT.height + DIGITS_GAP + DIGITS_SMALL_ROWS * SMALL_FONT.height;
const MIDDLE_ANCHOR_ROW = 1;

interface ScreenToFit {
  readonly menu: ResolvedMenu;
  readonly screen: ScreenModel;
  readonly index: number;
  readonly statusItemIndexes: readonly number[];
  readonly messageLengths: readonly number[];
  readonly panels: ReturnType<typeof readPanelData> | null;
  readonly offsets: Map<ItemModel, RowOffsets>;
}

interface TitleSpace {
  readonly layout: ScreenLayout;
  readonly areaHeight: number;
  readonly isTitleHorizontal: boolean;
}

interface FitContext extends TitleSpace {
  readonly menu: ResolvedMenu;
  readonly screen: ScreenModel;
  readonly index: number;
  readonly rows: readonly ItemModel[];
  readonly area: number;
  readonly width: number;
  readonly height: number;
  readonly moreSide: number;
}

const includeTitle = ({ isTitleHorizontal }: TitleSpace, parts: string[]) =>
  isTitleHorizontal ? [...parts, "title"] : parts;

const measureBelow = ({ layout, areaHeight, isTitleHorizontal }: TitleSpace) =>
  areaHeight -
  (isTitleHorizontal ? layout.measureBar("title") + layout.readOption("title", "spacing") : 0);

function fitVerticalTitle(
  screen: ScreenModel,
  layout: ScreenLayout,
  area: number,
  areaHeight: number,
) {
  const { readOption, measureInset, readFontSize, fit } = layout;
  const space =
    pickGivenSize(readOption("title", "height"), areaHeight) - 2 * measureInset("title");
  fit("title", 1, area, space / Math.max(1, screen.title.length));
  screen.title = screen.title.slice(
    0,
    Math.max(0, Math.floor(space / readFontHeight(readFontSize("title")))),
  );
}

function fitHorizontalTitle(screen: ScreenModel, layout: ScreenLayout, area: number) {
  const { readOption, measureInside, measureBar, fit } = layout;
  fit("title", screen.title.length, measureInside("title", area));
  if (isTabbedScreen(screen))
    fit("tabs", 1, area, measureBar("title") - 2 * readOption("tabs", "padding"));
}

function fitFirstScreen({ menu, index, area, layout }: FitContext) {
  if (!isFirstScreen(index)) return;
  const { measureInside, fit } = layout;
  const splash = menu.file["splash"] as { text?: string; pixels?: unknown } | undefined;
  if (splash && !splash.pixels)
    fit(
      "splash",
      String(splash.text ?? readMenuName(menu)).length,
      measureInside("splash", OLED_WIDTH),
    );
  fit("status", readMenuName(menu).length, measureInside("status", area));
}

function fitMessage({ menu, layout }: FitContext, messageLengths: readonly number[]) {
  const popupLabels = hasPoppingValues(menu)
    ? listToastItems(menu).map((item) => item.fullLabel.length)
    : [];
  if (messageLengths.length || popupLabels.length)
    layout.fit(
      "message",
      Math.max(...messageLengths, ...popupLabels),
      layout.measureInside("message", OLED_WIDTH),
    );
}

function fitText({ width, height, layout }: FitContext) {
  const { readOption, measureInset, measureInside, fit } = layout;
  fit(
    "text",
    1,
    measureInside("text", width),
    pickGivenSize(readOption("text", "height"), height - 2 * readOption("text", "spacing")) -
      2 * measureInset("text"),
  );
}

function fitWelcome({ menu, index, layout }: FitContext) {
  if (!isFirstScreen(index) || !menu.file["welcome"]) return;
  const { readOption, measureInset, measureInside, readFontSize, shrink, measureBar } = layout;
  const welcome = menu.file["welcome"] as {
    title?: unknown;
    lines?: unknown[];
    footer?: unknown;
  };
  const title = readWelcomeTitle(welcome);
  const lines = (welcome.lines ?? []).map(String);
  const footer = readWelcomeFooter(menu);
  const room = measureInside("welcome", OLED_WIDTH);
  const roomHeight =
    pickGivenSize(
      readOption("welcome", "height"),
      OLED_HEIGHT - 2 * readOption("welcome", "spacing"),
    ) -
    2 * measureInset("welcome");
  const isShown = (part: string, text: string) => Boolean(readOption(part, "shown") && text);
  shrink(
    ["welcomeTitle", "welcome", "welcomeFooter"],
    () =>
      title.length * readFontWidth(readFontSize("welcomeTitle")) <=
        room - 2 * measureInset("welcomeTitle") &&
      Math.max(0, ...lines.map((line) => line.length)) * readFontWidth(readFontSize("welcome")) <=
        room &&
      footer.length * readFontWidth(readFontSize("welcomeFooter")) <=
        room - 2 * measureInset("welcomeFooter") &&
      (isShown("welcomeTitle", title) ? measureBar("welcomeTitle") : 0) +
        readOption("welcomeTitle", "spacing") +
        lines.length * readFontHeight(readFontSize("welcome")) +
        (isShown("welcomeFooter", footer) ? measureBar("welcomeFooter") : 0) <=
        roomHeight,
  );
}

function fitSteps(context: FitContext) {
  const { screen, width, layout } = context;
  const { readOption, measureInset, measureInside, readFontSize, shrink, measureBar } = layout;
  const pages = readSteps(screen);
  const hasPagerRow =
    readOption("pager", "shown") &&
    Math.floor(readOption("pager", "anchor") / ANCHOR_COLUMN_COUNT) !== MIDDLE_ANCHOR_ROW;
  shrink(includeTitle(context, ["heading", "page", "pager"]), () => {
    const pager = hasPagerRow ? measureBar("pager") + readOption("pager", "spacing") : 0;
    const page =
      pickGivenSize(
        readOption("page", "height"),
        measureBelow(context) - pager - 2 * readOption("page", "spacing"),
      ) -
      2 * measureInset("page");
    const heading = readOption("heading", "shown")
      ? measureBar("heading") + readOption("heading", "spacing")
      : 0;
    const lines = Math.max(
      0,
      ...pages.map(
        (entry) => wrap(String(entry.body ?? ""), countTextCharacters(screen, "page")).length,
      ),
    );
    const titles = Math.max(0, ...pages.map((entry) => String(entry.title ?? "").length));
    return (
      heading + lines * readFontHeight(readFontSize("page")) <= page &&
      titles * readFontWidth(readFontSize("heading")) <=
        measureInside("page", width) - 2 * measureInset("heading") &&
      8 * readFontWidth(readFontSize("pager")) +
        readOption("dots", "spacing") * 2 +
        pages.length * (readOption("dots", "width") + readOption("dots", "spacing")) <=
        measureInside("pager", width)
    );
  });
}

function fitDigits(context: FitContext) {
  const { menu, area, isTitleHorizontal, layout } = context;
  const { measureInside, readFontSize, shrink } = layout;
  const labels = menu.items
    .filter((item) => item.kind === KIND_NUMBER.NUMBER && item.target > 0)
    .map((item) => item.fullLabel.length);
  if (isTitleHorizontal)
    shrink(
      ["title"],
      () =>
        Math.max(0, ...labels) * readFontWidth(readFontSize("title")) <=
          measureInside("title", area) && DIGITS_HEIGHT <= measureBelow(context),
    );
}

function fitGraph(context: FitContext) {
  const { screen, width, layout } = context;
  const { readOption, readFontSize, shrink } = layout;
  const characters =
    String(screen.source?.["maximum"] ?? "").length +
    String(screen.source?.["unit"] ?? "").length +
    encodeFlag(Number(screen.source?.["minimum"]) < 0);
  shrink(
    includeTitle(context, ["reading"]),
    () =>
      characters * readFontWidth(readFontSize("reading")) <=
        width - 2 * readOption("reading", "spacing") &&
      2 * (readFontHeight(readFontSize("reading")) + 2 * readOption("reading", "spacing")) <=
        measureBelow(context),
  );
}

function fitGrid({ rows, width, layout }: FitContext) {
  layout.fit(
    "caption",
    Math.max(0, ...rows.map((item) => item.label.length)),
    layout.measureInside("caption", width),
  );
}

function fitPanel(context: FitContext, data: ReturnType<typeof readPanelData>) {
  const { menu, screen, index, width, height, moreSide, layout } = context;
  const { readOption, measureInset, readFontSize, fit } = layout;
  if (screen.kind === TABLE_SCREEN_KIND) {
    fit(
      "rows",
      data.characters[index] ?? NaN,
      width - moreSide - 2 * readOption("rows", "padding") - 2 * ((data.across[index] ?? NaN) - 1),
    );
    fit(
      "header",
      1,
      readFontWidth(readFontSize("rows")),
      height -
        readFontHeight(readFontSize("rows")) -
        readOption("header", "spacing") -
        readOption("header", "border"),
    );
    return;
  }
  const across = Math.min(readOption("tiles", "columns"), data.slots[index] || screen.count);
  const tile =
    Math.floor((width + readOption("tiles", "spacing")) / across) - readOption("tiles", "spacing");
  for (const cell of data.cells.slice(
    data.first[index],
    (data.first[index] ?? NaN) + screen.count,
  )) {
    const space = tile * (cell.span ?? DEFAULT_CELL_SPAN) - 2 * measureInset("tiles");
    fit("tiles", countPanelCharacters(menu, cell), space);
    fit(
      "labels",
      cell.text.length,
      space,
      height -
        2 * measureInset("tiles") -
        readOption("labels", "spacing") -
        readFontHeight(readFontSize("tiles")),
    );
  }
}

function fitSelector({ rows, width, layout }: FitContext) {
  const { readOption } = layout;
  const room =
    width -
    2 *
      (readOption("selector", "border") +
        readOption("selector", "padding") +
        encodeFlag(Boolean(readOption("selector", "frame")))) -
    (readOption("selector", "look") === SELECTOR_LOOKS.indexOf("both") ? SELECTOR_ARROW_ROOM : 0);
  const limit = Math.max(1, Math.floor(room / SMALL_FONT.width));
  for (const item of rows) item.label = item.label.slice(0, limit).trimEnd();
}

function fitKind(context: FitContext, panels: ScreenToFit["panels"]) {
  switch (context.screen.kind) {
    case "steps":
      return fitSteps(context);
    case "digits":
      return fitDigits(context);
    case "graph":
      return fitGraph(context);
    case "grid":
      return fitGrid(context);
    case TABLE_SCREEN_KIND:
    case DASHBOARD_SCREEN_KIND:
      if (panels) fitPanel(context, panels);
      return;
    case "selector":
      return fitSelector(context);
  }
}

export function fitScreen({
  menu,
  screen,
  index,
  statusItemIndexes,
  messageLengths,
  panels,
  offsets,
}: ScreenToFit) {
  const layout = buildScreenLayout(screen);
  const { readOption, measureInset, measureInside } = layout;
  const area = measureInside("screen", OLED_WIDTH);
  const areaHeight =
    pickGivenSize(
      readOption("screen", "height"),
      OLED_HEIGHT - 2 * readOption("screen", "spacing"),
    ) -
    2 * measureInset("screen");
  const titlePosition = readOption("title", "position");
  const position = TITLE_POSITIONS[titlePosition];
  const isVertical = isTitlePositionVertical(titlePosition);
  const isTitleShown = Boolean(readOption("title", "shown") && position !== "hidden");
  const isTitleVertical = isTitleShown && isVertical;
  const isTitleHorizontal = isTitleShown && !isVertical;
  if (isTitleVertical) fitVerticalTitle(screen, layout, area, areaHeight);
  const side = isTitleVertical
    ? pickGivenSize(
        readOption("title", "width"),
        readFontWidth(layout.readFontSize("title")) + 2 * measureInset("title"),
      ) + readOption("title", "spacing")
    : 0;
  const width = area - side;
  const moreSide =
    readOption("more", "shown") &&
    readOption("more", "position") === MORE_ARROWS_POSITIONS.indexOf("right")
      ? MORE_ARROW_WIDTH + 2 * readOption("more", "spacing")
      : 0;
  const moreUnder =
    readOption("more", "shown") &&
    readOption("more", "position") !== MORE_ARROWS_POSITIONS.indexOf("right")
      ? MORE_ARROW_HEIGHT + 2 * readOption("more", "spacing")
      : 0;
  const rows = menu.items.slice(screen.first, screen.first + screen.count);
  if (isTitleHorizontal) fitHorizontalTitle(screen, layout, area);
  const titleSpace = { layout, areaHeight, isTitleHorizontal };
  const height = measureBelow(titleSpace);
  const context: FitContext = {
    ...titleSpace,
    menu,
    screen,
    index,
    rows,
    area,
    width,
    height,
    moreSide,
  };
  fitFirstScreen(context);
  fitMessage(context, messageLengths);
  if (screen.kind === "text") fitText(context);
  fitWelcome(context);
  fitKind(context, panels);
  fitScreenRows({
    menu,
    screen,
    index,
    statusItemIndexes,
    rows,
    offsets,
    dimensions: { width, height, areaHeight, moreUnder, moreSide },
    layout,
  });
}
