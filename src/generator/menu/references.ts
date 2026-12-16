import { encodeCondition, setSpaceRowConditions } from "./row/condition.ts";
import { buildWhenReason } from "../words/read.ts";
import { HELP_CHARACTERS } from "./limits.ts";
import { IDENTIFIER_PATTERN } from "./schema/require/identifier.ts";
import type { Setting } from "./model.ts";
import type { Reader, ReportProblem } from "./reader.ts";
import { buildActionName, findScreenById, findSetting } from "./reader.ts";
import { isListedWhenHidden } from "./screens/style.ts";
import { PREVIEW_CHARACTERS, checkHelpLength, checkText } from "./measure/text.ts";
import { mention } from "./mention.ts";
import type { Path } from "./problem.ts";

const PENDING_ONLY_CONDITION = encodeCondition(0);

function readWhenState(isInverted: boolean, style: Setting["style"]): "off" | "on" | "value" {
  if (isInverted) return "off";
  return style === "switch" ? "on" : "value";
}

function checkHelp(help: string, where: Path, reportProblem: ReportProblem): void {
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
      if (onlyHelp !== undefined) checkHelp(onlyHelp, [...where, "onlyHelp"], reportProblem);
      row.why = onlyHelp ?? onlyHelpWords[kind] ?? null;
    }
  }
}

function explainWait(
  { reportProblem, words }: Reader,
  { where, whenHelp }: { where: Path; whenHelp: string | undefined },
  target: Setting,
  isInverted: boolean,
): string {
  if (whenHelp !== undefined) checkHelp(whenHelp, [...where, "whenHelp"], reportProblem);
  const reason = buildWhenReason(words, target.label, readWhenState(isInverted, target.style));
  if (whenHelp === undefined && reason.length > HELP_CHARACTERS)
    reportProblem(
      [...where, "when"],
      `The help "${reason.slice(0, PREVIEW_CHARACTERS)}..." is ${reason.length} characters, and only ${HELP_CHARACTERS} fit. Shorten the label of that setting, or write your own ${mention("whenHelp")}.`,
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
        [...where, "when"],
        `There's no switch, number, range or choice called "${id}". Pick another setting.`,
      );
    else if (row.kind === "setting" && row.argument === index)
      reportProblem(
        [...where, "when"],
        "A row can't wait for its own setting. Pick another setting.",
      );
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
        [...where, "edit"],
        `There's no screen called "${id}". Pick a screen in the menu.`,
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
  for (const { target, id, where } of pendingActions) {
    if (!IDENTIFIER_PATTERN.test(id)) {
      reportProblem(
        where,
        `"${id}" can't be the name of an action. Use letters, digits and _, starting with a letter.`,
      );
      continue;
    }
    const name = buildActionName(id);
    let index = actions.findIndex((candidate) => candidate.name === name);
    if (index < 0) {
      actions.push({ name, confirm: null, then: "stay" });
      index = actions.length - 1;
    }
    target.action = index;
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
