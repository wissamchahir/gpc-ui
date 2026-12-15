import type { Screen } from "../menu/model.ts";
import { readSwitchLook } from "../menu/row/looks.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { checkId, createRow, createSetting } from "../menu/reader.ts";

export function readSwitchItem(
  reader: Reader,
  item: ItemOf<"switch">,
  screen: Screen,
  where: string,
): void {
  const {
    content: { settings },
  } = reader;
  const id = checkId(reader, item.id, where);
  readSwitchLook(reader, item, where);
  settings.push(
    createSetting(reader, {
      id,
      label: item.switch,
      style: "switch",
      minimum: 0,
      maximum: 1,
      initial: item.default ? 1 : 0,
    }),
  );
  screen.rows.push(createRow(reader, item.switch, "setting", settings.length - 1));
}
