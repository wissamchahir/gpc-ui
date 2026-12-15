import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { PROFILE_NAME_CHARACTERS } from "../menu/limits.ts";
import type { Profiles } from "../menu/model.ts";
import type { ReportProblem } from "../menu/reader.ts";
import { readThen } from "../menu/reader.ts";
import { NEEDS_NAME } from "./settings-schema.ts";

const DEFAULT_PROFILE_NAME = "Slot";

function readNames(
  given: NonNullable<ParsedMenuFile["profiles"]>,
  count: number,
  reportProblem: ReportProblem,
): string[] {
  if (given.names !== undefined && given.names.length !== count)
    reportProblem("profiles", `"names" needs ${count} names, one for each profile`);
  return Array.from({ length: count }, (_, profileIndex) => {
    const name = given.names
      ? given.names[profileIndex]
      : `${DEFAULT_PROFILE_NAME} ${profileIndex + 1}`;
    if (name === undefined) {
      reportProblem(`profiles name ${profileIndex + 1}`, NEEDS_NAME);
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
      "profiles",
      '"rename" is an entry of the pop-up, so it needs "popup"; leave "popup": false out, or "rename" out',
    );
  if (!hasPopup && given.afterCopy !== undefined)
    reportProblem("profiles afterCopy", 'Copy is an entry of the pop-up, and "popup" is false');
  if (!hasPopup && given.afterRename !== undefined)
    reportProblem("profiles afterRename", 'Rename is an entry of the pop-up, and "popup" is false');
  if (given.afterRename !== undefined && given.rename !== true)
    reportProblem("profiles afterRename", 'goes with "rename": true');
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
