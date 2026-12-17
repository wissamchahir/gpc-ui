import { useLayoutEffect, useRef, useState, type TransitionEvent } from "react";
import { AppRail } from "../app-rail/app-rail.tsx";
import type { Place } from "../build/problem.ts";
import { useBuild } from "../build/use-build.ts";
import { Components } from "../components/components.tsx";
import { useRemovals } from "../components/removal.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { PanelSlot } from "../panels/panel-slot.tsx";
import { PanelToggles } from "../panels/panel-toggles.tsx";
import { usePanels } from "../panels/use-panels.ts";
import { useEditor } from "../document/use-editor.ts";
import { useAutosave } from "../files/use-autosave.ts";
import { useFiles } from "../files/use-files.ts";
import { VisuallyHidden } from "../design-system/visually-hidden/visually-hidden.tsx";
import { Palette } from "../palette/palette.tsx";
import type { Preview } from "../palette/preview.ts";
import { usePaletteShortcut } from "../palette/use-palette-shortcut.ts";
import { Stage } from "../screen/stage.tsx";
import { INITIAL_SCRIPT_HEIGHT } from "../script/initial-height.ts";
import { Resizer } from "../script/resizer.tsx";
import { Script } from "../script/script.tsx";
import { Settings } from "../settings/settings.tsx";
import { useFocusRequest } from "./focus-request.ts";
import { useShortcuts } from "./use-shortcuts.ts";
import "./app.css";

const SCRIPT_HEIGHT_PROPERTY = "--script-height";
const TRACK_PROPERTIES: ReadonlySet<string> = new Set([
  "grid-template-columns",
  "grid-template-rows",
]);

export function App({ initialFile }: { initialFile: MenuFile }) {
  const editor = useEditor(initialFile);
  const build = useBuild(editor.file);
  const files = useFiles(editor, build);
  const removals = useRemovals(editor);
  const panels = usePanels();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [focusedOption, focusOption] = useFocusRequest<string>();
  const [focusedCodeLine, focusCodeLine] = useFocusRequest<number | null>();
  const [scriptHeight, setScriptHeight] = useState(INITIAL_SCRIPT_HEIGHT);
  const componentsPanel = useRef<HTMLElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const center = useRef<HTMLElement>(null);
  const openPalette = () => {
    panels.show("components");
    setIsPaletteOpen(true);
  };
  const showOption = (key: string) => {
    panels.show("settings");
    focusOption(key);
  };
  const showProblem = (place: Place) => {
    switch (place.kind) {
      case "component":
        editor.dispatch({ kind: "select", path: place.path });
        if (place.field !== null) showOption(place.field.key);
        return;
      case "code":
        panels.show("script");
        focusCodeLine(place.line);
        return;
      default: {
        const unhandled: never = place;
        return unhandled;
      }
    }
  };

  useAutosave(editor.file, reportError);
  usePaletteShortcut(openPalette);
  useShortcuts({
    undo: () => editor.dispatch({ kind: "undo" }),
    redo: () => editor.dispatch({ kind: "redo" }),
    save: files.save,
    open: files.open,
  });
  useLayoutEffect(() => {
    center.current?.style.setProperty(SCRIPT_HEIGHT_PROPERTY, `${scriptHeight}px`);
  }, [scriptHeight]);

  return (
    <div
      className="app"
      data-hidden={[...panels.hidden].join(" ")}
      data-motion={panels.motion}
      onTransitionEnd={(event: TransitionEvent<HTMLDivElement>) => {
        if (TRACK_PROPERTIES.has(event.propertyName)) panels.settle();
      }}
    >
      <VisuallyHidden element="h1">GPC UI</VisuallyHidden>
      <div className="app__rail">
        <AppRail
          editor={editor}
          files={files}
          isBuilt={build.kind === "built"}
          className="app__file-rail"
        />
        <PanelToggles panels={panels} />
      </div>
      <PanelSlot
        edge="left"
        isHidden={panels.hidden.has("components")}
        className="app__components-slot"
      >
        <Components
          editor={editor}
          removals={removals}
          panel={componentsPanel}
          className="app__components"
          onAdd={openPalette}
        />
      </PanelSlot>
      <main ref={center} className="app__center">
        <Stage
          editor={editor}
          build={build}
          preview={isPaletteOpen ? preview : null}
          fileError={files.error}
          className="app__stage"
          onFocusOption={showOption}
          onShowProblem={showProblem}
        />
        <PanelSlot
          edge="bottom"
          isHidden={panels.hidden.has("script")}
          className="app__script-slot"
        >
          <Resizer height={scriptHeight} area={center} onChange={setScriptHeight} />
          <Script
            build={build}
            isCopied={files.isCopied}
            onCopy={files.copyScript}
            focusedLine={focusedCodeLine}
            className="app__script"
          />
        </PanelSlot>
      </main>
      <PanelSlot
        edge="right"
        isHidden={panels.hidden.has("settings")}
        className="app__settings-slot"
      >
        <Settings
          editor={editor}
          removals={removals}
          focusedOption={focusedOption}
          problems={build.kind === "failed" ? build.problems : []}
          nameInput={nameInput}
          className="app__settings"
          onAdd={openPalette}
        />
      </PanelSlot>
      <Palette
        editor={editor}
        isOpen={isPaletteOpen}
        onOpenChange={setIsPaletteOpen}
        container={componentsPanel}
        nameInput={nameInput}
        onPreview={setPreview}
        className="app__palette"
      />
    </div>
  );
}
