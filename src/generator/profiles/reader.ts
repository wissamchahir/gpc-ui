import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, createRow, readScreenTitle } from "../menu/reader.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

export const NO_PROFILES_MESSAGE = `The menu has no profiles to switch. Add ${mention("profiles")} to the menu.`;

export function readProfilesItem(
  reader: Reader,
  item: ItemOf<"profiles">,
  screen: Screen,
  where: Path,
): void {
  const {
    reportProblem,
    profiles,
    references: { profileEdits },
  } = reader;
  reader.counts.profileRows++;
  if (!profiles) reportProblem([...where, "profiles"], NO_PROFILES_MESSAGE);
  const label = item.profiles;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "profiles", where);
  screen.rows.push(
    createRow(reader, {
      label,
      kind: "open",
      argument: target.index,
      source: [...where, "profiles"],
    }),
  );
  if (item.edit !== undefined) profileEdits.push({ screen: target.screen, id: item.edit, where });
}
