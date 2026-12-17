import { useState } from "react";
import type { Place } from "../build/problem.ts";
import { readOutput, type Build } from "../build/use-build.ts";
import { usePreview } from "../build/use-preview.ts";
import { IconButton } from "../design-system/icon-button/icon-button.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { readSelectedPath } from "../document/editor.ts";
import type { Path } from "../document/path.ts";
import { ROOT_MENU_PATH } from "../document/structure.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Preview } from "../palette/preview.ts";
import { ControllerStatus } from "./controller/status.tsx";
import { useController } from "./controller/use-controller.ts";
import { Display } from "./display.tsx";
import type { Mode } from "./mode.ts";
import { describeScreen, findFocus, pickPath, stepPath, type StepDirection } from "./navigation.ts";
import { Problems } from "./problems.tsx";
import { locate } from "./rows.ts";
import { createCompileCache } from "./simulator.ts";
import { useZen } from "./use-zen.ts";
import type { ScreenPick } from "./layout.ts";
import "./stage.css";

const SCROLLBAR_LABEL = "Scroll bar";
const SCROLLBAR_OPTION = "scrollbar";
const PLAYING_LABEL = "Playing";

type StageProperties = {
  editor: Editor;
  build: Build;
  preview: Preview | null;
  fileError: string | null;
  className: string;
  onFocusOption: (key: string) => void;
  onShowProblem: (place: Place) => void;
};

type LabelSource = {
  previewLabel: string | null;
  mode: Mode;
  isScrollbarShown: boolean;
  selectedLabel: string;
};

function readLabel(source: LabelSource): string {
  if (source.previewLabel !== null) return `Preview: ${source.previewLabel}`;
  if (source.mode === "play") return PLAYING_LABEL;
  if (source.isScrollbarShown) return SCROLLBAR_LABEL;
  return source.selectedLabel;
}

export function Stage({
  editor,
  build,
  preview,
  fileError,
  className,
  onFocusOption,
  onShowProblem,
}: StageProperties) {
  const [mode, setMode] = useState<Mode>("select");
  const [scrollbarPath, setScrollbarPath] = useState<Path | null>(null);
  const [compileProgram] = useState(createCompileCache);
  const [shownSelection, setShownSelection] = useState(editor.selection);
  if (editor.selection !== shownSelection) {
    setShownSelection(editor.selection);
    setMode("select");
  }
  const shownPreview = usePreview(preview);
  const selected = readSelectedPath(editor.selection);
  const shownScrollbarPath = selected?.length === 0 ? scrollbarPath : null;
  const file = shownPreview?.preview.file ?? editor.file;
  const viewPath = shownPreview?.preview.path ?? shownScrollbarPath ?? selected;
  const label = readLabel({
    previewLabel: shownPreview?.preview.label ?? null,
    mode,
    isScrollbarShown: shownScrollbarPath !== null,
    selectedLabel: describeScreen(editor.file, selected),
  });
  const shownMode = shownPreview === null ? mode : "select";
  const script = shownPreview?.script ?? readOutput(build)?.script ?? null;
  const view = useZen({
    script,
    file,
    selection: editor.selection,
    focus: findFocus(viewPath),
    cursor: locate(file, viewPath).cursor,
    isRunning: shownMode === "play",
    compileProgram,
  });
  const play = () => setMode("play");
  const controller = useController(view.zen, play);
  const restart = () => {
    play();
    view.restart();
  };
  const select = (path: Path) => editor.dispatch({ kind: "select", path });

  const pick = (screenPick: ScreenPick): boolean => {
    const path = pickPath(editor.file, selected, screenPick);
    if (path === null) return false;
    if (screenPick.kind === "scrollbar") {
      setScrollbarPath(shownScrollbarPath ?? selected ?? ROOT_MENU_PATH);
      onFocusOption(SCROLLBAR_OPTION);
    } else setScrollbarPath(null);
    select(path);
    return true;
  };

  const step = (direction: StepDirection) => {
    const path = stepPath(editor.file, selected, direction);
    if (path !== null) select(path);
  };

  return (
    <Panel element="section" label="Zen screen" className={className}>
      <PanelHead title="Screen">
        <ControllerStatus controller={controller} />
        {build.kind === "failed" && <Problems problems={build.problems} onShow={onShowProblem} />}
        <IconButton
          shape="edge"
          side="bottom"
          icon="restart"
          label="Restart Zen"
          onClick={restart}
        />
      </PanelHead>
      <div className="stage panel__fill">
        {fileError !== null && (
          <p className="stage__error" role="alert">
            {fileError}
          </p>
        )}
        <Display
          view={view}
          editor={preview === null ? editor : null}
          isWaiting={script === null && build.kind === "building"}
          mode={shownMode}
          label={label}
          onPick={pick}
          onStep={step}
          onPlay={play}
        />
      </div>
    </Panel>
  );
}
