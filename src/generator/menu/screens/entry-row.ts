import type { Path } from "../problem.ts";
import type { Screen } from "../model.ts";
import type { Reader } from "../reader.ts";
import { createRow, nameScreen } from "../reader.ts";

export function addOpenRow(
  reader: Reader,
  screen: Screen,
  opened: { label: string; id: string | undefined; index: number; where: Path; source: Path },
): void {
  const { label, id, index, where, source } = opened;
  screen.rows.push(createRow(reader, { label, kind: "open", argument: index, source }));
  nameScreen(reader, id, index, where);
}
