import { MENU_ACTION_INDEX } from "../generate/actions.ts";
import type { Finish, TextLine } from "../menu/model.ts";
import type { Path } from "../menu/problem.ts";
import type { Reader } from "../menu/reader.ts";

export function buildPlainLine(): TextLine {
  return { kind: "plain", value: 0, box: 0 };
}

export function addFinish(
  reader: Reader,
  action: string | undefined,
  icon: number,
  where: Path,
): number {
  const {
    content: { finishes },
    references: { pendingActions },
  } = reader;
  const finish: Finish = { action: -1, icon };
  if (action === "close") finish.action = MENU_ACTION_INDEX.CLOSE;
  else if (action === "reset") finish.action = MENU_ACTION_INDEX.RESET;
  else if (action !== undefined && action !== "back")
    pendingActions.push({ target: finish, id: action, where: [...where, "do"] });
  finishes.push(finish);
  return finishes.length - 1;
}
