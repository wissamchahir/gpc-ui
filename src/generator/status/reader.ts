import { formatQuotedList } from "../words/quoted-list.ts";
import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { LINE_CHARACTERS, MAXIMUM_STATUS_SETTINGS } from "../menu/limits.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import type { Menu } from "../menu/model.ts";
import type { ReportProblem, ResolvedReader } from "../menu/reader.ts";
import { findScreenById, findSetting } from "../menu/reader.ts";
import { checkTextFits } from "../menu/measure/text.ts";

const DEFAULT_SLEEP_AFTER_SECONDS = 60;

const DEFAULT_LAYOUT = "rows";

const DEFAULT_TITLE = "name";

const DEFAULT_VALUES = "plain";

const DEFAULT_WAKE_ON = "menu";

const DASHBOARD_EXCLUDED_KEYS = ["show", "layout", "title", "values", "divider"] as const;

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
  for (const id of status?.show ?? []) {
    const index = findSetting(reader, id.toLowerCase());
    const info = infos.findIndex((entry) => entry.variable === id);
    if (index >= 0) show.push(index);
    else if (info >= 0) {
      show.push(settings.length + info);
      isLive = true;
    } else
      reportProblem(
        "status show",
        `there is no setting with the id "${id}", nor an info row showing a variable called that`,
      );
  }
  if (show.length > MAXIMUM_STATUS_SETTINGS)
    reportProblem(
      "status show",
      `at most ${MAXIMUM_STATUS_SETTINGS} settings fit on the status screen`,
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
  if (excludedKeys.length > 0)
    reportProblem(
      "status dashboard",
      `the dashboard is the whole status screen, so leave out ${formatQuotedList(excludedKeys, "and")}`,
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
      "status dashboard",
      `there is no screen with the id "${id}"; give the dashboard "id": "${id}"`,
    );
    return null;
  }
  if (!dashboardScreens.has(screen)) {
    reportProblem(
      "status dashboard",
      `"${id}" is not a dashboard; the status screen can show a dashboard only`,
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
  checkTextFits(said, "status hint", LINE_CHARACTERS, reportProblem);
  if (hasOtherContent)
    reportProblem(
      "status hint",
      "the hint shows only on a status screen with no setting, profile or dashboard to show",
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
      "status layout",
      '"big" shows one value in the large font, so "show" names exactly one',
    );
  const title = given.title ?? DEFAULT_TITLE;
  if (title === "profile" && file.profiles === undefined)
    reportProblem(
      "status title",
      '"profile" shows the current profile\'s name, so the menu needs "profiles"',
    );
  const sleepAfter = given.sleepAfter ?? DEFAULT_SLEEP_AFTER_SECONDS;
  if (given.wakeOn !== undefined && sleepAfter === 0)
    reportProblem(
      "status wakeOn",
      'the screen never sleeps with "sleepAfter": 0, so nothing wakes it; leave out "wakeOn" or give "sleepAfter"',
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
