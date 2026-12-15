import { encodeCondition, setSpaceRowConditions } from "./row/condition.ts";
import { buildWhenReason } from "../words/read.ts";
import { HELP_CHARACTERS, LINE_CHARACTERS } from "./limits.ts";
import { IDENTIFIER_PATTERN } from "./schema/require/identifier.ts";
import type { Setting } from "./model.ts";
import type { Reader, ReportProblem } from "./reader.ts";
import { buildActionName, findScreenById, findSetting } from "./reader.ts";
import { isListedWhenHidden } from "./screens/style.ts";
import { PREVIEW_CHARACTERS, checkHelpLength, checkText, checkTextFits } from "./measure/text.ts";

const PENDING_ONLY_CONDITION = encodeCondition(0);

function readWhenState(isInverted: boolean, style: Setting["style"]): "off" | "on" | "value" {
  if (isInverted) return "off";
  return style === "switch" ? "on" : "value";
}

function checkHelp(help: string, where: string, reportProblem: ReportProblem): void {
  checkText(help, where, reportProblem);
  checkHelpLength(help, where, reportProblem);
}

function resolveOnlys(reader: Reader): void {
  const {
    reportProblem,
    words,
    style,
    references: { onlys },
  } = reader;
  const onlyHelpWords: Record<string, string> = words.onlyHelp;
  for (const { row, kind, where, follows, onlyHelp } of onlys) {
    row.when = PENDING_ONLY_CONDITION;
    setSpaceRowConditions(follows, PENDING_ONLY_CONDITION);
    if (isListedWhenHidden(style) && row.kind !== "header") {
      if (onlyHelp !== undefined) checkHelp(onlyHelp, `${where} onlyHelp`, reportProblem);
      row.why = onlyHelp ?? onlyHelpWords[kind] ?? null;
    }
  }
}

function explainWait(
  { reportProblem, words }: Reader,
  { where, whenHelp }: { where: string; whenHelp: string | undefined },
  target: Setting,
  isInverted: boolean,
): string {
  if (whenHelp !== undefined) checkHelp(whenHelp, `${where} whenHelp`, reportProblem);
  const reason = buildWhenReason(words, target.label, readWhenState(isInverted, target.style));
  if (whenHelp === undefined && reason.length > HELP_CHARACTERS)
    reportProblem(
      `${where} when`,
      `the reason "${reason.slice(0, PREVIEW_CHARACTERS)}..." made from "words" whenHelp is ${reason.length} characters; at most ${HELP_CHARACTERS}`,
    );
  return whenHelp ?? reason;
}

function resolveWhens(reader: Reader): void {
  const {
    reportProblem,
    style,
    content: { settings },
    references: { whens },
  } = reader;
  for (const { row, id, isInverted: invert, where, whenHelp, follows } of whens) {
    const index = findSetting(reader, id);
    const target = index < 0 ? undefined : settings[index];
    if (target === undefined)
      reportProblem(
        where,
        `"when" names "${id}", which is not the id of a switch, number, range, choice or several`,
      );
    else if (row.kind === "setting" && row.argument === index)
      reportProblem(where, `a row can't wait for its own setting "${id}"; it would hide itself`);
    else {
      row.when = encodeCondition(index, invert ? "inverted" : "normal");
      setSpaceRowConditions(follows ?? [], row.when);
      if (isListedWhenHidden(style) && row.kind !== "header")
        row.why = explainWait(reader, { where, whenHelp }, target, invert);
    }
  }
}

function resolveProfileEdits(reader: Reader): void {
  const {
    reportProblem,
    content: { screenIds },
    references: { profileEdits },
  } = reader;
  for (const { screen, id, where } of profileEdits) {
    const found = findScreenById(screenIds, id);
    if (!found)
      reportProblem(
        where,
        `"edit" must be the "id" of a screen in the menu; there is none called "${id}"`,
      );
    else screen.argument = found.screen + 1;
  }
}

function resolvePendingActions(reader: Reader): void {
  const {
    reportProblem,
    content: { actions },
    references: { pendingActions },
  } = reader;
  for (const { target, id, confirm, where } of pendingActions) {
    if (!IDENTIFIER_PATTERN.test(id)) {
      reportProblem(
        where,
        `"${id}" should be the id of an action: letters, digits and _, starting with a letter`,
      );
      continue;
    }
    const name = buildActionName(id);
    let index = actions.findIndex((candidate) => candidate.name === name);
    let action = actions[index];
    if (action === undefined) {
      action = { name, confirm: null, then: "stay" };
      actions.push(action);
      index = actions.length - 1;
    }
    target.action = index;
    if (confirm !== undefined) {
      checkTextFits(confirm, `${where} confirm`, LINE_CHARACTERS, reportProblem);
      if (action.confirm !== null && action.confirm !== confirm)
        reportProblem(where, `the action "${id}" already asks "${action.confirm}"`);
      action.confirm = confirm;
    }
  }
}

export function resolveReferences(reader: Reader): string[] {
  const onlyKinds = [...new Set(reader.references.onlys.map((entry) => entry.kind))];
  resolveOnlys(reader);
  resolveWhens(reader);
  resolveProfileEdits(reader);
  resolvePendingActions(reader);
  return onlyKinds;
}
