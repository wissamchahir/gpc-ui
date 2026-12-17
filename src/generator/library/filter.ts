import type { ScreenModel } from "../resolve/model.ts";
import type { PartName } from "../options/catalog.ts";
import { DASHBOARD_SCREEN_KIND, TABLE_SCREEN_KIND } from "../screens/kinds.ts";
import { isTabbedScreen } from "../screens/read.ts";
import { MORE_ARROWS_SCREENS } from "../more-arrows/part.ts";

type ScreenPredicate = (screen: ScreenModel) => boolean;

const isScreenOfKind =
  (kind: string): ScreenPredicate =>
  (screen) =>
    screen.kind === kind;

const isGraphScreen = isScreenOfKind("graph");
const isGridScreen = isScreenOfKind("grid");
const isStepsScreen = isScreenOfKind("steps");
const isTableScreen = isScreenOfKind(TABLE_SCREEN_KIND);
const isDashboardScreen = isScreenOfKind(DASHBOARD_SCREEN_KIND);

const PART_SCREENS: Readonly<Partial<Record<PartName, ScreenPredicate>>> = {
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
  more: (screen) => MORE_ARROWS_SCREENS.includes(screen.kind),
  caption: isGridScreen,
  text: isScreenOfKind("text"),
  page: isStepsScreen,
  heading: isStepsScreen,
  dots: isStepsScreen,
  pager: isStepsScreen,
  tabs: (screen) => isTabbedScreen(screen),
  picture: isScreenOfKind("picture"),
};

export const buildDrawingPartFilter = (part: PartName): ScreenPredicate =>
  PART_SCREENS[part] ?? (() => true);
