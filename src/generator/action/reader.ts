import { MENU_ACTION_INDEX } from "../generate/actions.ts";
import { LINE_CHARACTERS } from "../menu/limits.ts";
import type { Action, Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { buildActionName, checkId, createRow, readThen } from "../menu/reader.ts";
import { checkTextFits } from "../menu/measure/text.ts";

interface ActionTarget {
  argument: number;
  action: Action;
}

function readActionTarget(reader: Reader, item: ItemOf<"action">, where: string): ActionTarget {
  const {
    say,
    content: { actions },
  } = reader;
  if (item.do === "reset" || item.do === "close") {
    const argument = item.do === "reset" ? MENU_ACTION_INDEX.RESET : MENU_ACTION_INDEX.CLOSE;
    const action = actions[argument];
    if (item.confirm !== undefined) action.confirm = say(item.confirm);
    return { argument, action };
  }
  const id = checkId(reader, item.id, where);
  const action: Action = {
    name: buildActionName(id),
    confirm: item.confirm === undefined ? null : say(item.confirm),
    then: "stay",
  };
  actions.push(action);
  return { argument: actions.length - 1, action };
}

export function readActionItem(
  reader: Reader,
  item: ItemOf<"action">,
  screen: Screen,
  where: string,
): void {
  const { reportProblem } = reader;
  const label = item.action;
  const { argument, action } = readActionTarget(reader, item, where);
  if (item.then !== undefined) {
    const then = readThen(item.then, "stay");
    if (item.do === "close")
      reportProblem(`${where} then`, '"do": "close" already closes the menu, so it has no "then"');
    else if (action.then !== "stay" && action.then !== then)
      reportProblem(
        `${where} then`,
        `another row of the same action already says "${action.then}"; give them the same "then"`,
      );
    else action.then = then;
  }
  const confirmation = action.confirm;
  if (confirmation !== null)
    checkTextFits(confirmation, `${where} confirm`, LINE_CHARACTERS, reportProblem);
  if (item.hold && item.confirm !== undefined)
    reportProblem(where, 'use either "hold" or "confirm", not both: holding is the confirmation');
  screen.rows.push(createRow(reader, label, item.hold ? "hold" : "action", argument));
}
