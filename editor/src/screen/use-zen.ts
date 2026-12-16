import type { Zen } from "gpc-ui/simulator/index.ts";
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { MenuFile } from "../document/menu-file.ts";
import { measureLayout, type Layout } from "./layout.ts";
import type { Mode } from "./mode.ts";
import { paintScreen } from "./paint.ts";
import { startZen, type CompileCache, type ZenFocus } from "./simulator.ts";

const MAXIMUM_FRAME_MILLISECONDS = 100;
const RESTART_FOCUS: ZenFocus = "boot";

type Restart = { readonly viewKey: string; readonly count: number };

type ZenOptions = {
  script: string | null;
  file: MenuFile;
  focus: ZenFocus;
  cursor: readonly number[];
  mode: Mode;
  compileProgram: CompileCache;
};

export type ZenView = {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  readonly zen: RefObject<Zen | null>;
  readonly layout: RefObject<Layout | null>;
  readonly restart: () => void;
};

function runFrames(zen: Zen, canvas: HTMLCanvasElement, first: Uint8Array): () => void {
  let shown = first;
  let last = performance.now();
  let frame = 0;
  const tick = (now: number) => {
    zen.run(Math.min(now - last, MAXIMUM_FRAME_MILLISECONDS));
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
  const { script, file, focus, cursor, mode, compileProgram } = options;
  const canvas = useRef<HTMLCanvasElement>(null);
  const zen = useRef<Zen | null>(null);
  const layout = useRef<Layout | null>(null);
  const [restart, setRestart] = useState<Restart | null>(null);
  const isSelecting = mode === "select";
  const cursorKey = cursor.join(".");
  const viewKey = `${focus}:${cursorKey}:${mode}`;
  const currentRestart = restart?.viewKey === viewKey ? restart : null;
  const start = currentRestart === null ? focus : RESTART_FOCUS;
  const restartCount = currentRestart?.count ?? 0;
  const readFile = useEffectEvent(() => file);
  const readCursor = useEffectEvent(() => cursor);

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
    const stopFrames = isSelecting ? null : runFrames(started, element, shown);
    return () => {
      stopFrames?.();
      resize.disconnect();
    };
  }, [script, compileProgram, start, restartCount, cursorKey, isSelecting]);

  return {
    canvas,
    zen,
    layout,
    restart: () => setRestart({ viewKey, count: restartCount + 1 }),
  };
}
