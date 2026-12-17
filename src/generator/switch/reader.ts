import type { Screen } from "../menu/model.ts";
import { readSwitchLook } from "../menu/row/looks.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { checkId, createRow, createSetting } from "../menu/reader.ts";
import type { Path } from "../menu/problem.ts";

export function readSwitchItem(
  reader: Reader,
  item: ItemOf<"switch">,
  screen: Screen,
  where: Path,
): void {
  const {
    content: { settings },
  } = reader;
  const id = checkId(reader, item.id, [...where, "id"]);
  readSwitchLook(reader, item, where);
  settings.push(
    createSetting(reader, {
      id,
      label: item.switch,
      style: "switch",
      minimum: 0,
      maximum: 1,
      initial: item.default ? 1 : 0,
      options: [item.off ?? reader.words.off, item.on ?? reader.words.on],
    }),
  );
  screen.rows.push(
    createRow(reader, {
      label: item.switch,
      kind: "setting",
      argument: settings.length - 1,
      source: [...where, "switch"],
    }),
  );
}
