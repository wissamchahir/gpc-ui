import { useState } from "react";
import type { Build } from "../build/use-build.ts";
import { usePreview } from "../build/use-preview.ts";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ToggleGroup } from "../design-system/toggle-group/toggle-group.tsx";
import { selectedPath } from "../document/editor.ts";
import type { Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Preview } from "../palette/palette.tsx";
import { Display, type Mode } from "./display.tsx";
import { cursorFor, describeScreen, focusFor, pickPath, stepPath } from "./navigation.ts";
import { Problems } from "./problems.tsx";
import { createCompileCache } from "./simulator.ts";
import "./stage.css";

const MODES: readonly { readonly value: Mode; readonly label: string }[] = [
  { value: "select", label: "Select" },
  { value: "play", label: "Play" },
];
const SCROLLBAR_LABEL = "Scroll bar";
const SCROLLBAR_OPTION = "scrollbar";
const PLAYING_LABEL = "Playing";
const ROOT_MENU: Path = ["menu"];

type Hold = { readonly path: Path; readonly label: string };

type StageProperties = {
  editor: Editor;
  build: Build;
  preview: Preview | null;
  fileError: string | null;
  className: string;
  onFocusOption: (key: string) => void;
};

const findMode = (value: string): Mode | undefined =>
  MODES.find((mode) => mode.value === value)?.value;

export function Stage({
  editor,
  build,
  preview,
  fileError,
  className,
  onFocusOption,
}: StageProperties) {
  const [mode, setMode] = useState<Mode>("select");
  const [hold, setHold] = useState<Hold | null>(null);
  const [compileProgram] = useState(createCompileCache);
  const previewBuild = usePreview(preview?.insertion ?? null);
  const shownPreview =
    preview !== null && previewBuild?.kind === "built"
      ? { preview, script: previewBuild.script }
      : null;
  const selected = selectedPath(editor.selection);
  const activeHold = selected?.length === 0 ? hold : null;
  const file = shownPreview?.preview.insertion.file ?? editor.file;
  const viewPath = shownPreview?.preview.insertion.path ?? activeHold?.path ?? selected;
  const label =
    shownPreview !== null
      ? `Preview: ${shownPreview.preview.label}`
      : mode === "play"
        ? PLAYING_LABEL
        : (activeHold?.label ?? describeScreen(editor.file, selected));
  const select = (path: Path) => editor.dispatch({ kind: "select", path });

  return (
    <Panel element="section" label="Zen screen" className={className}>
      <PanelHead title="Screen">
        <ToggleGroup
          label="Screen mode"
          value={mode}
          options={MODES}
          width="fit"
          onChange={(value) => setMode(findMode(value) ?? mode)}
        />
      </PanelHead>
      <div className="stage panel__fill">
        {fileError !== null && (
          <p className="stage__error" role="alert">
            {fileError}
          </p>
        )}
        <Display
          script={shownPreview?.script ?? build.script}
          file={file}
          focus={focusFor(viewPath)}
          cursor={cursorFor(file, viewPath)}
          mode={shownPreview === null ? mode : "select"}
          label={label}
          compileProgram={compileProgram}
          onPick={(pick) => {
            const path = pickPath(editor.file, selected, pick);
            if (path === null) return false;
            if (pick.kind === "scrollbar") {
              setHold({ path: activeHold?.path ?? selected ?? ROOT_MENU, label: SCROLLBAR_LABEL });
              onFocusOption(SCROLLBAR_OPTION);
            } else setHold(null);
            select(path);
            return true;
          }}
          onStep={(direction) => {
            const path = stepPath(editor.file, selected, direction);
            if (path !== null) select(path);
          }}
        />
      </div>
      {build.kind === "failed" && (
        <Problems
          file={editor.file}
          problems={build.problems}
          className="panel__fixed"
          onSelect={select}
        />
      )}
    </Panel>
  );
}
