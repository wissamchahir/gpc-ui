import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, createRow, readScreenTitle } from "../menu/reader.ts";

export function readProfilesItem(
  reader: Reader,
  item: ItemOf<"profiles">,
  screen: Screen,
  where: string,
): void {
  const {
    reportProblem,
    profiles,
    references: { profileEdits },
  } = reader;
  reader.counts.profileRows++;
  if (!profiles)
    reportProblem(
      where,
      'a profiles screen needs "profiles" in the menu file, like { "count": 3 }',
    );
  const label = item.profiles;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "profiles", `"${label}"`);
  screen.rows.push(createRow(reader, label, "open", target.index));
  if (item.edit !== undefined) profileEdits.push({ screen: target.screen, id: item.edit, where });
}
