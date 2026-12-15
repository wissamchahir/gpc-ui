import type { ResolvedMenu, ScreenModel } from "../resolve/model.ts";
import type { PartName } from "../options/catalog.ts";
import { DASHBOARD_SCREEN_KIND, TABLE_SCREEN_KIND } from "../screens/kinds.ts";
import { isTabbedScreen } from "../screens/read.ts";
import { isStatusOn } from "../status/visibility.ts";
import { MORE_ARROWS_SCREENS } from "../more-arrows/part.ts";

type ScreenPredicate = (menu: ResolvedMenu, screen: ScreenModel) => boolean;

const isScreenOfKind =
  (kind: string): ScreenPredicate =>
  (_menu, screen) =>
    screen.kind === kind;

const hasNoSource: ScreenPredicate = (_menu, screen) => screen.source === null;
const hasInputReader: ScreenPredicate = (menu, screen) =>
  hasNoSource(menu, screen) && isStatusOn(menu);
const isGraphScreen = isScreenOfKind("graph");
const isGridScreen = isScreenOfKind("grid");
const isStepsScreen = isScreenOfKind("steps");
const isTableScreen = isScreenOfKind(TABLE_SCREEN_KIND);
const isDashboardScreen = isScreenOfKind(DASHBOARD_SCREEN_KIND);

const PART_SCREENS: Readonly<Partial<Record<PartName, ScreenPredicate>>> = {
  sticks: hasInputReader,
  triggers: hasInputReader,
  buttons: hasInputReader,
  status: hasNoSource,
  plot: isGraphScreen,
  reading: isGraphScreen,
  cells: isGridScreen,
  paged: isScreenOfKind("paged"),
  selector: isScreenOfKind("selector"),
  carousel: isScreenOfKind("carousel"),
  rows: isTableScreen,
  header: isTableScreen,
  tiles: isDashboardScreen,
  labels: isDashboardScreen,
  more: (_menu, screen) => MORE_ARROWS_SCREENS.includes(screen.kind),
  caption: isGridScreen,
  text: isScreenOfKind("text"),
  page: isStepsScreen,
  heading: isStepsScreen,
  dots: isStepsScreen,
  pager: isStepsScreen,
  tabs: (_menu, screen) => isTabbedScreen(screen),
  picture: isScreenOfKind("picture"),
  splash: hasNoSource,
  welcome: hasNoSource,
  welcomeTitle: hasNoSource,
  welcomeFooter: hasNoSource,
};

export const buildDrawingPartFilter =
  (part: PartName, menu: ResolvedMenu) => (screen: ScreenModel) =>
    (PART_SCREENS[part] ?? (() => true))(menu, screen);
