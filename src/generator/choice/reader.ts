import { MAXIMUM_SEGMENTS, PICK_FROM } from "../menu/limits.ts";
import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import {
  checkId,
  createRow,
  addReservedScreen,
  createSetting,
  readScreenTitle,
} from "../menu/reader.ts";
import { readRadio } from "../menu/row/looks.ts";
import { checkText } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";
import { CHOICE_OPTIONS_MESSAGE } from "./schema.ts";

const SEGMENTS_LOOK = "segments";

const LIST_PICK = "list";

interface Choice {
  item: Pick<ItemOf<"choice">, "pick" | "look" | "mark" | "title" | "default">;
  id: string;
  label: string;
  options: string[];
  where: Path;
}

function addChoice(reader: Reader, screen: Screen, choice: Choice): void {
  const { item, id, label, options, where } = choice;
  const {
    reportProblem,
    content: { settings },
  } = reader;
  if (options.length < 2) reportProblem([...where, "options"], CHOICE_OPTIONS_MESSAGE);
  options.forEach((option, position) =>
    checkText(option, [...where, "options", position], reportProblem),
  );
  let initial = 0;
  if (item.default !== undefined) {
    initial = options.indexOf(item.default);
    if (initial < 0)
      reportProblem(
        [...where, "default"],
        `"${item.default}" isn't one of the options. Pick one of the options.`,
      );
  }
  const isRadio = readRadio(reader, item, where);
  const isSegments = item.look === SEGMENTS_LOOK;
  if (isSegments && options.length > MAXIMUM_SEGMENTS)
    reportProblem(
      [...where, "options"],
      `Segments fit ${MAXIMUM_SEGMENTS} options at most, and this choice has ${options.length}. Take out options, or change the ${mention("look")}.`,
    );
  if (isSegments && item.pick === LIST_PICK)
    reportProblem(
      [...where, "pick"],
      `Segments show every option at once, so there's no pick list. Take out ${mention("pick")}.`,
    );
  const index = settings.length;
  settings.push(
    createSetting(reader, {
      id,
      label,
      style: "choice",
      minimum: 0,
      maximum: Math.max(options.length - 1, 1),
      initial: Math.max(initial, 0),
      options,
      hasSegments: isSegments,
    }),
  );
  const row = createRow(reader, {
    label,
    kind: "setting",
    argument: index,
    source: [...where, "choice"],
  });
  const title = readScreenTitle(item, label);
  if (
    !isRadio &&
    (item.pick === LIST_PICK || (item.pick === undefined && options.length >= PICK_FROM))
  ) {
    const pickScreen = addReservedScreen(reader, title, "list", where);
    pickScreen.screen.rows = options.map((option, position) =>
      createRow(reader, {
        label: option,
        kind: "choose",
        argument: index,
        source: [...where, "options", position],
      }),
    );
    row.edit = pickScreen.index + 1;
  }
  screen.rows.push(row);
  if (isRadio)
    screen.rows.push(
      ...options.map((option, position) =>
        createRow(reader, {
          label: option,
          kind: "option",
          argument: position,
          source: [...where, "options", position],
        }),
      ),
    );
}

export function readChoiceItem(
  reader: Reader,
  item: ItemOf<"choice">,
  screen: Screen,
  where: Path,
): void {
  const id = checkId(reader, item.id, [...where, "id"]);
  addChoice(reader, screen, { item, id, label: item.choice, options: item.options, where });
}
