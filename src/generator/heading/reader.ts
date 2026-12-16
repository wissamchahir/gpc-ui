import { checkTextLength } from "../menu/validation/text-length.ts";
import { HEADER_CHARACTERS, MAXIMUM_FOLDS } from "../menu/limits.ts";
import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { createRow } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

export function readHeaderItem(
  reader: Reader,
  item: ItemOf<"header">,
  screen: Screen,
  where: Path,
): void {
  const { reportProblem } = reader;
  const source = [...where, "header"];
  checkText(item.header, source, reportProblem);
  checkTextLength(item.header, source, HEADER_CHARACTERS, reportProblem, " between its lines");
  if (item.fold !== undefined) {
    if (item.when !== undefined)
      reportProblem(
        [...where, "when"],
        "A header that folds can't wait for a setting. Take out this condition, and put it on the rows under the header.",
      );
    if (reader.counts.foldCount >= MAXIMUM_FOLDS)
      reportProblem(
        [...where, "fold"],
        `Only ${MAXIMUM_FOLDS} headers can fold. Take out the fold here.`,
      );
    if (item.fold) reader.counts.foldStart |= 2 ** reader.counts.foldCount;
    screen.rows.push(
      createRow(reader, {
        label: item.header,
        kind: "fold",
        argument: reader.counts.foldCount,
        source,
      }),
    );
    reader.counts.foldCount++;
  } else {
    if (item.help !== undefined)
      reportProblem(
        [...where, "help"],
        `A header can't be selected, so it has no help. Take out the help, or turn on ${mention("fold")}.`,
      );
    screen.rows.push(
      createRow(reader, { label: item.header, kind: "header", argument: 0, source }),
    );
  }
}
