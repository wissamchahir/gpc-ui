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
import { CHOICE_OPTIONS_MESSAGE } from "./schema.ts";

const SEGMENTS_LOOK = "segments";

const LIST_PICK = "list";

interface Choice {
  item: Pick<ItemOf<"choice">, "pick" | "look" | "mark" | "title" | "default">;
  id: string;
  label: string;
  options: string[];
  where: string;
}

function addChoice(reader: Reader, screen: Screen, choice: Choice): void {
  const { item, id, label, options, where } = choice;
  const {
    reportProblem,
    content: { settings },
  } = reader;
  if (options.length < 2) reportProblem(where, CHOICE_OPTIONS_MESSAGE);
  options.forEach((option, position) =>
    checkText(option, `${where} option ${position + 1}`, reportProblem),
  );
  let initial = 0;
  if (item.default !== undefined) {
    initial = options.indexOf(item.default);
    if (initial < 0) reportProblem(where, '"default" must be one of the options');
  }
  const isRadio = readRadio(reader, item, where);
  const isSegments = item.look === SEGMENTS_LOOK;
  if (isSegments && options.length > MAXIMUM_SEGMENTS)
    reportProblem(
      where,
      `"segments" draws the options side by side, ${MAXIMUM_SEGMENTS} at most; this choice has ${options.length}`,
    );
  if (isSegments && item.pick === LIST_PICK)
    reportProblem(
      where,
      'a choice drawn as segments shows every option at once, so it has no pick list; leave out "pick"',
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
  const row = createRow(reader, label, "setting", index);
  const title = readScreenTitle(item, label);
  if (
    !isRadio &&
    (item.pick === LIST_PICK || (item.pick === undefined && options.length >= PICK_FROM))
  ) {
    const pickScreen = addReservedScreen(reader, title, "list", where);
    pickScreen.screen.rows = options.map((option) => createRow(reader, option, "choose", index));
    row.edit = pickScreen.index + 1;
  }
  screen.rows.push(row);
  if (isRadio)
    screen.rows.push(
      ...options.map((option, position) => createRow(reader, option, "option", position)),
    );
}

export function readChoiceItem(
  reader: Reader,
  item: ItemOf<"choice">,
  screen: Screen,
  where: string,
): void {
  const id = checkId(reader, item.id, where);
  addChoice(reader, screen, { item, id, label: item.choice, options: item.options, where });
}
