import type { Screen } from "../../menu/model.ts";
import type { ItemOf, Reader } from "../../menu/reader.ts";
import { createRow } from "../../menu/reader.ts";

export function readProfileItem(
  reader: Reader,
  item: ItemOf<"profile">,
  screen: Screen,
  where: string,
): void {
  const { reportProblem, profiles } = reader;
  reader.counts.profileRows++;
  if (!profiles)
    reportProblem(where, 'a profile row needs "profiles" in the menu file, like { "count": 3 }');
  screen.rows.push(createRow(reader, item.profile, "profile", 0));
}
