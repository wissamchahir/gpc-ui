import type { Panel, PanelContext } from "./read.ts";
import { readDashboard, readTable } from "./read.ts";
import { readValueWords } from "../words/read.ts";
import type { Reader } from "../menu/reader.ts";
import { findSetting } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { readVariable } from "../menu/values/read.ts";

type PanelInfoSpecification = Parameters<PanelContext["addInfo"]>[0];

function buildEmptyPanel(): Panel {
  return {
    header: null,
    bands: [],
    top: 0,
    bodyY: 0,
    pitch: 1,
    visible: 1,
    columnRules: [],
    ruleTop: 0,
    ruleBottom: 0,
  };
}

function addPanelInfo(reader: Reader, specification: PanelInfoSpecification): number {
  const {
    say,
    content: { infos },
  } = reader;
  const { variablePath, ...info } = specification;
  readVariable(reader, info.variable, variablePath);
  infos.push({
    ...info,
    label: say(info.label),
    low: null,
    high: null,
    big: null,
  });
  return infos.length - 1;
}

export function readPanels(reader: Reader): Set<number> {
  const {
    reportProblem,
    say,
    words,
    style,
    content: { settings, panels },
    references: { pendingPanels },
  } = reader;
  const panelContext: PanelContext = {
    reportProblem,
    say,
    checkText: (text, where) => checkText(text, where, reportProblem),
    findSetting: (id) => findSetting(reader, id),
    settings,
    addInfo: (specification) => addPanelInfo(reader, specification),
    style,
    words: readValueWords(words),
  };
  const dashboardScreens = new Set<number>();
  for (const { item, slot, where } of pendingPanels) {
    const isTable = "table" in item;
    if (!isTable) dashboardScreens.add(slot.index);
    const panel = isTable
      ? readTable(item, where, panelContext)
      : readDashboard(item, where, panelContext);
    slot.screen.argument = panels.length;
    panels.push(panel ?? buildEmptyPanel());
  }
  return dashboardScreens;
}
