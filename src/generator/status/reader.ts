import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { LINE_CHARACTERS, MAXIMUM_STATUS_SETTINGS } from "../menu/limits.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import type { Menu } from "../menu/model.ts";
import type { ReportProblem, ResolvedReader } from "../menu/reader.ts";
import { findScreenById, findSetting } from "../menu/reader.ts";
import { checkTextFits } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

const STATUS_KEY = "status";

const DEFAULT_SLEEP_AFTER_SECONDS = 60;

const DEFAULT_LAYOUT = "rows";

const DEFAULT_TITLE = "name";

const DEFAULT_VALUES = "plain";

const DEFAULT_WAKE_ON = "menu";

const DASHBOARD_EXCLUDED_KEYS = ["show", "layout", "title", "values", "divider"] as const;

const DASHBOARD_PATH: Path = [STATUS_KEY, "dashboard"];

type StatusFile = Exclude<NonNullable<ParsedMenuFile["status"]>, false>;

function readShow(
  reader: ResolvedReader,
  status: StatusFile | undefined,
): { show: number[]; isLive: boolean } {
  const {
    reportProblem,
    content: { settings, infos },
  } = reader;
  const show: number[] = [];
  let isLive = false;
  (status?.show ?? []).forEach((id, position) => {
    const index = findSetting(reader, id.toLowerCase());
    const info = infos.findIndex((entry) => entry.variable === id);
    if (index >= 0) show.push(index);
    else if (info >= 0) {
      show.push(settings.length + info);
      isLive = true;
    } else
      reportProblem(
        [STATUS_KEY, "show", position],
        `There's no setting or info row called "${id}". Pick another setting.`,
      );
  });
  if (show.length > MAXIMUM_STATUS_SETTINGS)
    reportProblem(
      [STATUS_KEY, "show"],
      `Only ${MAXIMUM_STATUS_SETTINGS} settings fit on the status screen. Take out ${show.length - MAXIMUM_STATUS_SETTINGS}.`,
    );
  return { show, isLive };
}

function readStatusDashboard(
  reader: ResolvedReader,
  given: StatusFile,
  dashboardScreens: Set<number>,
): number | null {
  const {
    reportProblem,
    content: { screenIds },
  } = reader;
  const id = given.dashboard;
  if (id === undefined) return null;
  const found = findScreenById(screenIds, id);
  const dashboard = readDashboardScreen(reportProblem, id, found?.screen, dashboardScreens);
  const excludedKeys = DASHBOARD_EXCLUDED_KEYS.filter((key) => given[key] !== undefined);
  for (const key of excludedKeys)
    reportProblem(
      [STATUS_KEY, key],
      "The dashboard fills the whole status screen, so this does nothing. Take it out.",
    );
  return dashboard;
}

function readDashboardScreen(
  reportProblem: ReportProblem,
  id: string,
  screen: number | undefined,
  dashboardScreens: Set<number>,
): number | null {
  if (screen === undefined) {
    reportProblem(
      DASHBOARD_PATH,
      `There's no dashboard called "${id}". Pick a dashboard in the menu.`,
    );
    return null;
  }
  if (!dashboardScreens.has(screen)) {
    reportProblem(
      DASHBOARD_PATH,
      `"${id}" isn't a dashboard, and the status screen can only show a dashboard. Pick a dashboard in the menu.`,
    );
    return null;
  }
  return screen;
}

function readHint(
  reader: ResolvedReader,
  given: string | undefined,
  hasOtherContent: boolean,
): string | null {
  const { reportProblem, say } = reader;
  if (given === undefined) return null;
  const said = say(given);
  const hintPath = [STATUS_KEY, "hint"];
  checkTextFits(said, hintPath, LINE_CHARACTERS, reportProblem);
  if (hasOtherContent)
    reportProblem(
      hintPath,
      "The hint only shows when the status screen has no setting, profile or dashboard. Take out the hint, or the others.",
    );
  return said;
}

export function readStatus(reader: ResolvedReader, dashboardScreens: Set<number>): Menu["status"] {
  const { file, reportProblem } = reader;
  if (file.status === false) return null;
  const { show, isLive } = readShow(reader, file.status);
  const given = file.status ?? {};
  const layout = given.layout ?? DEFAULT_LAYOUT;
  if (layout === "big" && show.length !== 1)
    reportProblem(
      [STATUS_KEY, "layout"],
      `The big layout shows one setting, and ${mention("show")} lists ${show.length}. Show exactly one setting.`,
    );
  const title = given.title ?? DEFAULT_TITLE;
  if (title === "profile" && file.profiles === undefined)
    reportProblem(
      [STATUS_KEY, "title"],
      `The title shows the profile name, and the menu has no ${mention("profiles")}. Add profiles, or pick another title.`,
    );
  const sleepAfter = given.sleepAfter ?? DEFAULT_SLEEP_AFTER_SECONDS;
  if (given.wakeOn !== undefined && sleepAfter === 0)
    reportProblem(
      [STATUS_KEY, "wakeOn"],
      `The screen never sleeps, so nothing wakes it. Set ${mention("sleepAfter")} above 0, or take this out.`,
    );
  const dashboard = readStatusDashboard(reader, given, dashboardScreens);
  const hasOtherContent =
    dashboard !== null || show.length > 0 || (file.profiles !== undefined && title === "name");
  return {
    show,
    sleepMilliseconds: convertSecondsToMilliseconds(sleepAfter),
    layout,
    title,
    isBoxed: (given.values ?? DEFAULT_VALUES) === "boxed",
    isLive,
    dashboard,
    hint: readHint(reader, given.hint, hasOtherContent),
    divider: given.divider ?? null,
    wakeOn: given.wakeOn ?? DEFAULT_WAKE_ON,
  };
}
