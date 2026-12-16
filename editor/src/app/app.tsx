import { useLayoutEffect, useRef, useState } from "react";
import { AppRail } from "../app-rail/app-rail.tsx";
import { useBuild } from "../build/use-build.ts";
import { Components } from "../components/components.tsx";
import { useRemovals } from "../components/removal.ts";
import type { MenuFile } from "../document/menu-file.ts";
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
import { useOptionFocus } from "./option-focus.ts";
import { useShortcuts } from "./use-shortcuts.ts";
import "./app.css";

const SCRIPT_HEIGHT_PROPERTY = "--script-height";

export function App({ initialFile }: { initialFile: MenuFile }) {
  const editor = useEditor(initialFile);
  const build = useBuild(editor.file);
  const files = useFiles(editor, build);
  const removals = useRemovals(editor);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [focusedOption, focusOption] = useOptionFocus();
  const [scriptHeight, setScriptHeight] = useState(INITIAL_SCRIPT_HEIGHT);
  const componentsPanel = useRef<HTMLElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const center = useRef<HTMLElement>(null);
  const openPalette = () => setIsPaletteOpen(true);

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
    <div className="app">
      <VisuallyHidden element="h1">GPC UI</VisuallyHidden>
      <AppRail
        editor={editor}
        files={files}
        isBuilt={build.kind === "built"}
        className="app__rail"
      />
      <Components
        editor={editor}
        removals={removals}
        panel={componentsPanel}
        className="app__components"
        onAdd={openPalette}
      />
      <main ref={center} className="app__center">
        <Stage
          editor={editor}
          build={build}
          preview={isPaletteOpen ? preview : null}
          fileError={files.error}
          className="app__stage"
          onFocusOption={focusOption}
        />
        <Resizer height={scriptHeight} onChange={setScriptHeight} />
        <Script
          build={build}
          isCopied={files.isCopied}
          onCopy={files.copyScript}
          className="app__script"
        />
      </main>
      <Settings
        editor={editor}
        removals={removals}
        focusedOption={focusedOption}
        nameInput={nameInput}
        className="app__settings"
        onAdd={openPalette}
      />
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
