import type { Screen } from "../menu/model.ts";
import { readPicture } from "./bitmap.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import { addOpenRow } from "../menu/screens/entry-row.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

export function readPictureItem(
  reader: Reader,
  item: ItemOf<"picture">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem } = reader;
  const label = item.picture;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "picture", where);
  if (item.full && item.title !== undefined)
    reportProblem(
      [...where, "title"],
      `A full picture covers the title bar, so it shows no title. Take out this title, or take out ${mention("full")}.`,
    );
  target.screen.argument = readPicture(reader, {
    source: item.pixels,
    isInverted: item.invert === true,
    place: item.full === true ? "full" : "titled",
    where,
  });
  addOpenRow(reader, screen, {
    label,
    id: item.id,
    index: target.index,
    where,
    source: [...where, "picture"],
  });
}
