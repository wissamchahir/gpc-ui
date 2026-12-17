import type { Zen } from "gpc-ui/simulator/index.ts";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { EditorSelection } from "../document/editor.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { measureLayout, type Layout } from "./layout.ts";
import { paintScreen } from "./paint.ts";
import { startZen, type CompileCache, type ZenFocus } from "./simulator.ts";

const MAXIMUM_FRAME_MILLISECONDS = 100;
const RESTART_FOCUS: ZenFocus = "boot";

type Restart = { readonly selection: EditorSelection; readonly count: number };

type ZenOptions = {
  script: string | null;
  file: MenuFile;
  selection: EditorSelection;
  focus: ZenFocus;
  cursor: readonly number[];
  isRunning: boolean;
  compileProgram: CompileCache;
};

export type ZenView = {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  readonly zen: RefObject<Zen | null>;
  readonly layout: RefObject<Layout | null>;
  readonly restart: () => void;
};

type Frames = {
  zen: Zen;
  canvas: HTMLCanvasElement;
  first: Uint8Array;
  isRunning: RefObject<boolean>;
};

function runFrames({ zen, canvas, first, isRunning }: Frames): () => void {
  let shown = first;
  let last = performance.now();
  let frame = 0;
  const tick = (now: number) => {
    if (isRunning.current) zen.run(Math.min(now - last, MAXIMUM_FRAME_MILLISECONDS));
    last = now;
    if (!zen.oled.every((pixel, index) => pixel === shown[index])) {
      shown = Uint8Array.from(zen.oled);
      paintScreen(canvas, shown);
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

export function useZen(options: ZenOptions): ZenView {
  const { script, file, selection, focus, cursor, isRunning, compileProgram } = options;
  const canvas = useRef<HTMLCanvasElement>(null);
  const zen = useRef<Zen | null>(null);
  const layout = useRef<Layout | null>(null);
  const [restart, setRestart] = useState<Restart | null>(null);
  const running = useRef(isRunning);
  const cursorKey = cursor.join(".");
  const currentRestart = isRunning && restart?.selection === selection ? restart : null;
  const start = currentRestart === null ? focus : RESTART_FOCUS;
  const restartCount = currentRestart?.count ?? 0;
  const readFile = useEffectEvent(() => file);
  const readCursor = useEffectEvent(() => cursor);
  useLayoutEffect(() => {
    running.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    const element = canvas.current;
    const program = script === null ? null : compileProgram(script);
    if (element === null || program === null) return;
    const started = startZen(program, readFile(), start, readCursor());
    zen.current = started;
    const shown = Uint8Array.from(started.oled);
    paintScreen(element, shown);
    layout.current = start === "menu" ? measureLayout(started) : null;
    const resize = new ResizeObserver(() => paintScreen(element, shown));
    resize.observe(element);
    const stopFrames = runFrames({
      zen: started,
      canvas: element,
      first: shown,
      isRunning: running,
    });
    return () => {
      stopFrames();
      resize.disconnect();
    };
  }, [script, compileProgram, start, restartCount, cursorKey, selection]);

  return {
    canvas,
    zen,
    layout,
    restart: () => setRestart({ selection, count: restartCount + 1 }),
  };
}
