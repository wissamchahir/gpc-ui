import { MENU_ACTION_INDEX } from "../generate/actions.ts";
import { LINE_CHARACTERS } from "../menu/limits.ts";
import type { Action, Screen } from "../menu/model.ts";
import type { ItemOf, Reader } from "../menu/reader.ts";
import { buildActionName, checkId, createRow, readThen } from "../menu/reader.ts";
import { checkTextFits } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

interface ActionTarget {
  argument: number;
  action: Action;
}

function readActionTarget(reader: Reader, item: ItemOf<"action">, where: Path): ActionTarget {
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
  const id = checkId(reader, item.id, [...where, "id"]);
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
  where: Path,
): void {
  const { reportProblem } = reader;
  const label = item.action;
  const { argument, action } = readActionTarget(reader, item, where);
  if (item.then !== undefined) {
    const then = readThen(item.then, "stay");
    if (item.do === "close")
      reportProblem(
        [...where, "then"],
        `This action closes the menu, so nothing can follow it. Take out ${mention("then")}.`,
      );
    else if (action.then !== "stay" && action.then !== then)
      reportProblem(
        [...where, "then"],
        `Another row with this action already goes to "${action.then}". Use the same ${mention("then")} on both.`,
      );
    else action.then = then;
  }
  const confirmation = action.confirm;
  if (confirmation !== null)
    checkTextFits(confirmation, [...where, "confirm"], LINE_CHARACTERS, reportProblem);
  if (item.hold && item.confirm !== undefined)
    reportProblem(
      [...where, "confirm"],
      `Holding the button already confirms it. Take out this confirmation, or take out ${mention("hold")}.`,
    );
  screen.rows.push(
    createRow(reader, {
      label,
      kind: item.hold ? "hold" : "action",
      argument,
      source: [...where, "action"],
    }),
  );
}
