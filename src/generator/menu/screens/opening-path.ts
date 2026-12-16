import type { Menu, OpenPath, PageEntry, Screen } from "../model.ts";
import { formatQuotedList } from "../../words/quoted-list.ts";
import type { ResolvedReader } from "../reader.ts";
import { SCREEN_NAME_PREFIX, findScreenById } from "../reader.ts";

const HOME_SCREEN_INDEX = 0;

function findPathTo(screens: Screen[], pages: PageEntry[], target: number): OpenPath | null {
  const pathsByScreen = new Map<number, OpenPath>([[HOME_SCREEN_INDEX, []]]);
  for (const [from, path] of pathsByScreen) {
    const source = screens[from];
    if (source === undefined) continue;
    const group = source.page >= 0 ? pages[source.page] : undefined;
    const siblingScreens = group
      ? pages.slice(group.first, group.last + 1).map((entry) => entry.screen)
      : [];
    for (const sibling of siblingScreens) {
      if (!pathsByScreen.has(sibling)) pathsByScreen.set(sibling, path);
    }
    source.rows.forEach((row, cursor) => {
      if (row.kind !== "open" || pathsByScreen.has(row.argument)) return;
      pathsByScreen.set(row.argument, [...path, { screen: from, cursor }]);
    });
  }
  return pathsByScreen.get(target) ?? null;
}

export function readOpenAt(reader: ResolvedReader): Menu["openAt"] {
  const {
    file,
    reportProblem,
    content: { screens, pages, screenIds },
  } = reader;
  const given = file.openAt;
  if (given === undefined) return "home";
  if (given === "home" || given === "last") return given;
  const named = findScreenById(screenIds, given);
  if (!named) {
    const knownIds = screenIds.map((entry) =>
      entry.name.slice(SCREEN_NAME_PREFIX.length).toLowerCase(),
    );
    reportProblem(
      ["openAt"],
      screenIds.length > 0
        ? `There's no screen called "${given}". Pick home, last or one of ${formatQuotedList(knownIds)}.`
        : `There's no screen called "${given}", and no screen has a name. Pick home or last.`,
    );
    return "home";
  }
  if (named.screen === HOME_SCREEN_INDEX) return "home";
  const path = findPathTo(screens, pages, named.screen);
  if (path) return { screen: named.screen, path };
  reportProblem(
    ["openAt"],
    `No row leads to "${given}" from the first screen. Pick another screen.`,
  );
  return "home";
}
