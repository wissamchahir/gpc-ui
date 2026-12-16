import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useBuild } from "../build/use-build.ts";
import { Components } from "../components/components.tsx";
import { useRemovals } from "../components/removal.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { useEditor } from "../document/use-editor.ts";
import { useAutosave } from "../files/use-autosave.ts";
import { useFiles } from "../files/use-files.ts";
import { Palette, type Preview } from "../palette/palette.tsx";
import { usePaletteShortcut } from "../palette/use-palette-shortcut.ts";
import { Stage } from "../screen/stage.tsx";
import { INITIAL_SCRIPT_HEIGHT, Resizer } from "../script/resizer.tsx";
import { Script } from "../script/script.tsx";
import { Settings } from "../settings/settings.tsx";
import { TopBar } from "../top-bar/top-bar.tsx";
import { useShortcuts } from "./use-shortcuts.ts";
import "./app.css";

const FOCUS_MILLISECONDS = 1400;
const SCRIPT_HEIGHT_PROPERTY = "--script-height";

type OptionFocus = { readonly key: string; readonly at: number };

function useOptionFocus(): [string | null, (key: string) => void] {
  const [focus, setFocus] = useState<OptionFocus | null>(null);
  useEffect(() => {
    if (focus === null) return;
    const timer = setTimeout(() => setFocus(null), FOCUS_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [focus]);
  return [focus?.key ?? null, (key) => setFocus({ key, at: Date.now() })];
}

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
  const center = useRef<HTMLDivElement>(null);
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
      <TopBar
        editor={editor}
        files={files}
        isBuilt={build.kind === "built"}
        className="app__top-bar"
      />
      <Components
        editor={editor}
        removals={removals}
        panel={componentsPanel}
        className="app__components"
        onAdd={openPalette}
      />
      <div ref={center} className="app__center">
        <Stage
          editor={editor}
          build={build}
          preview={isPaletteOpen ? preview : null}
          fileError={files.error}
          className="app__stage"
          onFocusOption={focusOption}
        />
        <Resizer height={scriptHeight} onChange={setScriptHeight} />
        <Script build={build} className="app__script" />
      </div>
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
      />
    </div>
  );
}
