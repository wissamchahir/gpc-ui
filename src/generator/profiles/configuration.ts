import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { PROFILE_NAME_CHARACTERS } from "../menu/limits.ts";
import type { Profiles } from "../menu/model.ts";
import type { ReportProblem } from "../menu/reader.ts";
import { readThen } from "../menu/reader.ts";
import { mention } from "../menu/mention.ts";

const PROFILES_KEY = "profiles";
const DEFAULT_PROFILE_NAME = "Slot";

function readNames(
  given: NonNullable<ParsedMenuFile["profiles"]>,
  count: number,
  reportProblem: ReportProblem,
): string[] {
  if (given.names !== undefined && given.names.length !== count)
    reportProblem(
      [PROFILES_KEY, "names"],
      `There ${given.names.length === 1 ? "is 1 name" : `are ${given.names.length} names`} for ${count} profiles. Give one name for each profile.`,
    );
  return Array.from({ length: count }, (_, profileIndex) => {
    const name = given.names
      ? given.names[profileIndex]
      : `${DEFAULT_PROFILE_NAME} ${profileIndex + 1}`;
    if (name === undefined) {
      reportProblem(
        [PROFILES_KEY, "names"],
        `Profile ${profileIndex + 1} has no name. Add a name.`,
      );
      return "";
    }
    return name.padEnd(PROFILE_NAME_CHARACTERS, " ");
  });
}

export function readProfiles(file: ParsedMenuFile, reportProblem: ReportProblem): Profiles | null {
  const given = file.profiles;
  if (given === undefined) return null;
  const { count } = given;
  const names = readNames(given, count, reportProblem);
  const hasPopup = given.popup !== false;
  if (!hasPopup && given.rename === true)
    reportProblem(
      [PROFILES_KEY, "rename"],
      `Renaming happens in the pop-up, and the ${mention("popup")} is off. Turn the pop-up on, or turn renaming off.`,
    );
  if (!hasPopup && given.afterCopy !== undefined)
    reportProblem(
      [PROFILES_KEY, "afterCopy"],
      `Copy is an entry of the pop-up, and the ${mention("popup")} is off. Turn the pop-up on, or take this out.`,
    );
  if (!hasPopup && given.afterRename !== undefined)
    reportProblem(
      [PROFILES_KEY, "afterRename"],
      `Rename is an entry of the pop-up, and the ${mention("popup")} is off. Turn the pop-up on, or take this out.`,
    );
  if (given.afterRename !== undefined && given.rename !== true)
    reportProblem(
      [PROFILES_KEY, "afterRename"],
      `This only applies when ${mention("rename")} is on. Turn renaming on, or take this out.`,
    );
  return {
    count,
    names,
    canRename: given.rename ?? false,
    after: readThen(given.after, "stay"),
    afterCopy: readThen(given.afterCopy, "back"),
    afterRename: readThen(given.afterRename, "back"),
    hasPopup,
  };
}
