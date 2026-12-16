import type { Screen } from "../../menu/model.ts";
import type { ItemOf, Reader } from "../../menu/reader.ts";
import { createRow } from "../../menu/reader.ts";
import type { Path } from "../../menu/problem.ts";
import { NO_PROFILES_MESSAGE } from "../reader.ts";

export function readProfileItem(
  reader: Reader,
  item: ItemOf<"profile">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem, profiles } = reader;
  reader.counts.profileRows++;
  if (!profiles) reportProblem([...where, "profile"], NO_PROFILES_MESSAGE);
  screen.rows.push(
    createRow(reader, {
      label: item.profile,
      kind: "profile",
      argument: 0,
      source: [...where, "profile"],
    }),
  );
}
