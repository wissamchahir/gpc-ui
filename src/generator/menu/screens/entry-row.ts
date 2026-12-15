import type { Screen } from "../model.ts";
import type { Reader } from "../reader.ts";
import { createRow, nameScreen } from "../reader.ts";

export function addOpenRow(
  reader: Reader,
  screen: Screen,
  opened: { label: string; id: string | undefined; index: number; where: string },
): void {
  const { label, id, index, where } = opened;
  screen.rows.push(createRow(reader, label, "open", index));
  nameScreen(reader, id, index, where);
}
