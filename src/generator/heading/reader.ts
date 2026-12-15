import { checkTextLength } from "../menu/validation/text-length.ts";
import { HEADER_CHARACTERS, MAXIMUM_FOLDS } from "../menu/limits.ts";
import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { createRow } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";

export function readHeaderItem(
  reader: Reader,
  item: ItemOf<"header">,
  screen: Screen,
  where: string,
): void {
  const { reportProblem } = reader;
  checkText(item.header, `${where} header`, reportProblem);
  checkTextLength(
    item.header,
    `${where} header`,
    HEADER_CHARACTERS,
    reportProblem,
    " between its lines",
  );
  if (item.fold !== undefined) {
    if (item.when !== undefined)
      reportProblem(
        where,
        'a header that folds can\'t wait for a setting; put the "when" on the rows under it',
      );
    if (reader.counts.foldCount >= MAXIMUM_FOLDS)
      reportProblem(where, `at most ${MAXIMUM_FOLDS} headers can fold`);
    if (item.fold) reader.counts.foldStart |= 2 ** reader.counts.foldCount;
    screen.rows.push(createRow(reader, item.header, "fold", reader.counts.foldCount));
    reader.counts.foldCount++;
  } else {
    if (item.help !== undefined)
      reportProblem(
        where,
        'a header can\'t be selected, so it has no "help"; give it "fold" and the cursor stops on it',
      );
    screen.rows.push(createRow(reader, item.header, "header", 0));
  }
}
