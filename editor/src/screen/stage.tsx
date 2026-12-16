import { useState } from "react";
import type { Place } from "../build/problem.ts";
import { readOutput, type Build } from "../build/use-build.ts";
import { usePreview } from "../build/use-preview.ts";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { readSelectedPath } from "../document/editor.ts";
import type { Path } from "../document/path.ts";
import { ROOT_MENU_PATH } from "../document/structure.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Preview } from "../palette/preview.ts";
import { Display } from "./display.tsx";
import type { Mode } from "./mode.ts";
import { describeScreen, findFocus, pickPath, stepPath, type StepDirection } from "./navigation.ts";
import { Problems } from "./problems.tsx";
import { Sidebar } from "./sidebar.tsx";
import { locate } from "./rows.ts";
import { createCompileCache } from "./simulator.ts";
import { useModeShortcuts } from "./use-mode-shortcuts.ts";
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
}: StageProperties) {
  const [mode, setMode] = useState<Mode>("select");
  const [scrollbarPath, setScrollbarPath] = useState<Path | null>(null);
  const [compileProgram] = useState(createCompileCache);
  const previewBuild = usePreview(preview?.insertion ?? null);
  const shownPreview =
    preview !== null && previewBuild?.kind === "built"
      ? { preview, script: previewBuild.script }
      : null;
  const selected = readSelectedPath(editor.selection);
  const shownScrollbarPath = selected?.length === 0 ? scrollbarPath : null;
  const file = shownPreview?.preview.insertion.file ?? editor.file;
  const viewPath = shownPreview?.preview.insertion.path ?? shownScrollbarPath ?? selected;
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
    focus: findFocus(viewPath),
    cursor: locate(file, viewPath).cursor,
    mode: shownMode,
    compileProgram,
  });
  useModeShortcuts(setMode);
  const select = (path: Path) => editor.dispatch({ kind: "select", path });
  const show = (place: Place) => {
    select(place.path);
    if (place.field !== null) onFocusOption(place.field.key);
  };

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
        {build.kind === "failed" && <Problems problems={build.problems} onShow={show} />}
      </PanelHead>
      <div className="stage-row panel__fill">
        <Sidebar
          mode={shownMode}
          zen={view.zen}
          file={file}
          onModeChange={setMode}
          onRestart={view.restart}
        />
        <div className="stage">
          {fileError !== null && (
            <p className="stage__error" role="alert">
              {fileError}
            </p>
          )}
          <Display
            view={view}
            isWaiting={script === null}
            mode={shownMode}
            label={label}
            onPick={pick}
            onStep={step}
          />
        </div>
      </div>
    </Panel>
  );
}
