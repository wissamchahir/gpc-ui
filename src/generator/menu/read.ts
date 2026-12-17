import { checkTextLength } from "./validation/text-length.ts";
import { checkWordsFit, readWords } from "../words/read.ts";
import { readScreenSaver } from "../screen-saver/reader.ts";
import { OPTIONS_BUTTON, findButton } from "./controls/buttons.ts";
import { readClosing } from "./screens/closing.ts";
import { readCode } from "./screens/code.ts";
import { readControlRoles } from "./controls/roles.ts";
import { readDevice } from "./controls/device.ts";
import { resolveFastStep } from "./values/fast-step.ts";
import type { ParsedMenuFile } from "./schema/file.ts";
import { describeUnknownOpenButton } from "./schema/file.ts";
import { checkFit, checkMessageLabels } from "./measure/fit.ts";
import { FONT_CELL, measureRowHeight } from "./measure/geometry.ts";
import { expandGlyphs } from "./measure/glyphs.ts";
import { LINE_CHARACTERS } from "./limits.ts";
import { MenuError } from "./error.ts";
import type { Path, Problem } from "./problem.ts";
import { readMessages } from "./screens/messages.ts";
import type { Controller, Menu } from "./model.ts";
import { readOpenAt } from "./screens/opening-path.ts";
import { readPanels } from "../panel/resolve.ts";
import { readProfiles } from "../profiles/configuration.ts";
import { parseMenuFile } from "./parse.ts";
import { recoverProblems } from "./recover.ts";
import type { ReportProblem, Reader, ResolvedReader, Say } from "./reader.ts";
import { readThen } from "./reader.ts";
import { resolveReferences } from "./references.ts";
import { addMenuScreen } from "../list/reader.ts";
import { addTabs } from "../tabs/reader.ts";
import { readSplash } from "../splash/reader.ts";
import { readStatus } from "../status/reader.ts";
import { readStyle } from "./screens/style.ts";
import { checkText } from "./measure/text.ts";
import { readWelcome } from "../welcome/reader.ts";

const DEFAULT_MENU_TITLE = "MENU";
const ROOT_PATH: Path = ["menu"];

export function readMenu(input: unknown, shouldDeferMessageLabels = false): Menu {
  return recoverProblems(input, (current) =>
    readMenuFile(parseMenuFile(current), shouldDeferMessageLabels),
  );
}

export function readMenuFile(file: ParsedMenuFile, shouldDeferMessageLabels = false): Menu {
  const menu = readFile(file);
  if (!shouldDeferMessageLabels) checkMessageLabels(menu);
  return menu;
}

function createSay(controller: Controller): Say {
  return (text) => expandGlyphs(text, controller);
}

function createReader(
  given: Pick<
    Reader,
    | "file"
    | "reportProblem"
    | "say"
    | "controller"
    | "words"
    | "hasHints"
    | "style"
    | "cell"
    | "rowStep"
    | "profiles"
  >,
): Reader {
  return {
    ...given,
    content: {
      screens: [],
      pages: [],
      settings: [],
      infos: [],
      pictures: [],
      graphs: [],
      icons: [],
      screenIds: [],
      editorScreens: { digits: -1, name: -1, copy: -1 },
      actions: [
        { name: "_ACTION_RESET", confirm: null, then: "stay" },
        { name: "_ACTION_CLOSE", confirm: null, then: "stay" },
      ],
      finishes: [],
      panels: [],
      symbols: [],
    },
    references: {
      onlys: [],
      pendingPanels: [],
      pendingActions: [],
      whens: [],
      ids: new Set<string>(),
      aliases: new Map<string, number>(),
      profileEdits: [],
    },
    counts: {
      foldCount: 0,
      foldStart: 0,
      profileRows: 0,
    },
  };
}

function addMenuScreens(reader: Reader): void {
  const { file } = reader;
  if (file.menu.pages !== undefined) {
    addTabs(reader, file.menu.pages, ROOT_PATH);
    return;
  }
  addMenuScreen(reader, file.menu, {
    title: file.menu.title ?? DEFAULT_MENU_TITLE,
    where: ROOT_PATH,
  });
}

function checkName(reader: ResolvedReader): void {
  const { file, reportProblem } = reader;
  checkTextLength(file.name, ["name"], LINE_CHARACTERS, reportProblem);
  checkText(file.name, ["name"], reportProblem);
}

function readBehavior(
  reader: ResolvedReader,
): Pick<
  Menu,
  "shouldRememberCursor" | "hasPageJump" | "backAtHome" | "afterPick" | "afterDigits" | "code"
> {
  const { file } = reader;
  return {
    shouldRememberCursor: file.rememberCursor,
    hasPageJump: file.pageJump,
    backAtHome: file.backAtHome,
    afterPick: readThen(file.afterPick, "back"),
    afterDigits: readThen(file.afterDigits, "back"),
    code: readCode(file.code),
  };
}

function readFile(file: ParsedMenuFile): Menu {
  const problems: Problem[] = [];
  const reportProblem: ReportProblem = (path, message, overflow) => {
    problems.push(overflow === undefined ? { path, message } : { path, message, overflow });
  };

  const collected = collectMenu(file, reportProblem);
  const resolved = resolveMenuLinks(collected.reader);
  return finishMenu(collected, resolved, problems);
}

function collectMenu(file: ParsedMenuFile, reportProblem: ReportProblem) {
  const { controller } = file;
  const say = createSay(controller);
  const words = readWords(
    file.words,
    say,
    (text, where) => checkText(text, where, reportProblem),
    reportProblem,
  );

  const { open } = file;
  const openButton = findButton(open);
  if (!openButton) reportProblem(["open"], describeUnknownOpenButton(open));
  if (openButton === OPTIONS_BUTTON)
    reportProblem(["open"], "The Options button already opens the menu. Pick another button.");

  const { hints: hasHints, rowOptions: hasRowOptions } = file;
  const fastStep = resolveFastStep(file.fastStep);
  const style = readStyle(file);
  const cell = FONT_CELL[style.text];
  checkWordsFit(words, cell.width, reportProblem);
  const rowStep = measureRowHeight(style);

  const profiles = readProfiles(file, reportProblem);
  const reader = createReader({
    file,
    reportProblem,
    say,
    controller,
    words,
    hasHints,
    style,
    cell,
    rowStep,
    profiles,
  });
  addMenuScreens(reader);

  if (profiles && reader.counts.profileRows === 0)
    reportProblem(["profiles"], "No row switches profiles. Add one to the menu.");

  return { reader, openButton, hasRowOptions, fastStep };
}

function resolveMenuLinks(reader: Reader) {
  for (const setting of reader.content.settings) setting.name = setting.id.toUpperCase();

  const onlyKinds = resolveReferences(reader);
  const dashboardScreens = readPanels(reader);
  const { ids, aliases, onlys } = reader.references;
  const resolvedReader: ResolvedReader = { ...reader, references: { ids, aliases, onlys } };
  return { reader: resolvedReader, onlyKinds, dashboardScreens };
}

function finishMenu(
  { openButton, hasRowOptions, fastStep }: ReturnType<typeof collectMenu>,
  { reader, onlyKinds, dashboardScreens }: ReturnType<typeof resolveMenuLinks>,
  problems: Problem[],
): Menu {
  const { file, reportProblem, controller, hasHints, style, profiles, words } = reader;
  checkFit(reader);
  const status = readStatus(reader, dashboardScreens);
  checkName(reader);

  const splash = readSplash(reader);
  const {
    confirmStart,
    dialog,
    shouldWrapDialog,
    toast,
    toastFull,
    saved,
    dialogButtons,
    bar,
    spinnerCorner,
    holdLook,
  } = readMessages(reader);
  const welcome = readWelcome(reader);

  const controls = readControlRoles(file, openButton ?? "", reportProblem);

  const screenSaver = readScreenSaver(reader);
  const { closeMilliseconds, shouldCloseAfterSaves } = readClosing(reader);
  const openAt = readOpenAt(reader);
  const { shouldRememberCursor, hasPageJump, backAtHome, afterPick, afterDigits, code } =
    readBehavior(reader);

  const device = readDevice(reader, onlyKinds);
  if (problems.length > 0 || openButton === undefined) throw new MenuError(problems);

  return {
    device,
    name: file.name,
    controller,
    open: openButton,
    hasHints,
    finishes: reader.content.finishes,
    panels: reader.content.panels,
    symbols: reader.content.symbols,
    hasRowOptions,
    fastStep,
    look: style.look,
    style,
    controls,
    screenSaver,
    closeMilliseconds,
    shouldCloseAfterSaves,
    openAt,
    shouldRememberCursor,
    backAtHome,
    hasPageJump,
    afterPick,
    afterDigits,
    code,
    status,
    splash,
    welcome,
    confirmStart,
    dialog,
    shouldWrapDialog,
    dialogButtons,
    toast,
    toastFull,
    saved,
    bar,
    spinnerCorner,
    holdLook,
    folds: { count: reader.counts.foldCount, start: reader.counts.foldStart },
    screens: reader.content.screens,
    pages: reader.content.pages,
    settings: reader.content.settings,
    infos: reader.content.infos,
    pictures: reader.content.pictures,
    graphs: reader.content.graphs,
    icons: reader.content.icons,
    profiles,
    editorScreens: reader.content.editorScreens,
    screenIds: reader.content.screenIds,
    actions: reader.content.actions,
    words,
  };
}
