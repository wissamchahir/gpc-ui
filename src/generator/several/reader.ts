import { MAXIMUM_SEVERAL } from "../menu/limits.ts";
import type { Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import {
  checkId,
  createRow,
  addReservedScreen,
  createSetting,
  readScreenTitle,
} from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { SEVERAL_OPTIONS_MESSAGE } from "./schema.ts";

export function readSeveralItem(
  reader: Reader,
  item: ItemOf<"multiple">,
  screen: Screen,
  where: string,
): void {
  const {
    reportProblem,
    content: { settings },
  } = reader;
  const id = checkId(reader, item.id, where);
  const { options } = item;
  if (options.length < 2 || options.length > MAXIMUM_SEVERAL)
    reportProblem(where, SEVERAL_OPTIONS_MESSAGE);
  options.forEach((option, position) => {
    checkText(option, `${where} option ${position + 1}`, reportProblem);
    if (options.indexOf(option) !== position)
      reportProblem(where, `the option "${option}" is listed twice`);
  });
  let mask = 0;
  for (const name of item.default ?? []) {
    const bit = options.indexOf(name);
    if (bit < 0) reportProblem(where, `"default" has "${name}", which is not one of the options`);
    else mask |= 1 << bit;
  }
  const label = item.multiple;
  const title = readScreenTitle(item, label);
  const index = settings.length;
  const setting = createSetting(reader, {
    id,
    label,
    style: "several",
    minimum: 0,
    maximum: (1 << Math.min(Math.max(options.length, 1), MAXIMUM_SEVERAL)) - 1,
    initial: mask,
    options,
  });
  settings.push(setting);
  const pick = addReservedScreen(reader, title, "list", where);
  pick.screen.rows = options.map((option) => createRow(reader, option, "pick", index));
  setting.pick = pick.index;
  screen.rows.push(createRow(reader, label, "setting", index));
}
