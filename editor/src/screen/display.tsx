import type { Zen } from "gpc-ui/simulator/index.ts";
import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from "react";
import { Button } from "../design-system/button/button.tsx";
import type { MenuFile } from "../document/menu-file.ts";
import { KEY_BUTTONS, PAD_BUTTONS } from "./buttons.ts";
import {
  measureLayout,
  outlineFor,
  pickAt,
  type Area,
  type Layout,
  type Point,
  type ScreenPick,
} from "./layout.ts";
import { paintScreen } from "./paint.ts";
import { openMenu, startZen, type CompileCache, type ZenFocus } from "./simulator.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./size.ts";
import "./display.css";

export type Mode = "select" | "play";

type DisplayProperties = {
  script: string;
  file: MenuFile;
  focus: ZenFocus;
  cursor: readonly number[];
  mode: Mode;
  label: string;
  compileProgram: CompileCache;
  onPick: (pick: ScreenPick) => boolean;
  onStep: (direction: 1 | -1) => void;
};

type Restart = { readonly viewKey: string; readonly from: ZenFocus; readonly count: number };

const MAXIMUM_FRAME_MILLISECONDS = 100;
const WHEEL_STEP = 40;
const SIZE_LABEL = `${SCREEN_WIDTH} × ${SCREEN_HEIGHT}`;
const PERCENT = 100;
const BUILDING_TEXT = "Building…";

const toPercent = (value: number, total: number): string => `${(value / total) * PERCENT}%`;

function placeOutline(element: HTMLElement, area: Area): void {
  element.style.setProperty("--outline-top", toPercent(area.top, SCREEN_HEIGHT));
  element.style.setProperty("--outline-height", toPercent(area.height, SCREEN_HEIGHT));
  element.style.setProperty("--outline-left", toPercent(area.left, SCREEN_WIDTH));
  element.style.setProperty("--outline-width", toPercent(area.width, SCREEN_WIDTH));
}

function readPoint(event: MouseEvent<HTMLCanvasElement>): Point {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.floor(((event.clientX - box.left) / box.width) * SCREEN_WIDTH),
    y: Math.floor(((event.clientY - box.top) / box.height) * SCREEN_HEIGHT),
  };
}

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

export function Display(properties: DisplayProperties) {
  const { script, file, focus, cursor, mode, label, compileProgram, onPick, onStep } = properties;
  const canvas = useRef<HTMLCanvasElement>(null);
  const outline = useRef<HTMLSpanElement>(null);
  const zen = useRef<Zen | null>(null);
  const layout = useRef<Layout | null>(null);
  const wheel = useRef(0);
  const [isOutlined, setIsOutlined] = useState(false);
  const [restart, setRestart] = useState<Restart | null>(null);
  const isSelecting = mode === "select";
  const cursorKey = cursor.join(".");
  const viewKey = `${focus}:${cursorKey}:${mode}`;
  const start = restart?.viewKey === viewKey ? restart.from : focus;
  const restartCount = restart?.viewKey === viewKey ? restart.count : 0;
  const readFile = useEffectEvent(() => file);
  const readCursor = useEffectEvent(() => cursor);

  useEffect(() => {
    const element = canvas.current;
    const program = script === "" ? null : compileProgram(script);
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

  const showOutline = (point: Point) => {
    if (outline.current === null) return;
    placeOutline(outline.current, outlineFor(layout.current, pickAt(layout.current, point)));
    setIsOutlined(true);
  };

  const restartFrom = (from: ZenFocus) => setRestart({ viewKey, from, count: restartCount + 1 });

  return (
    <div className="display">
      <div className="display__frame">
        <div className="display__tags" aria-hidden="true">
          <span className="display__tag">{label}</span>
          <span className="display__size">{SIZE_LABEL}</span>
        </div>
        <span
          ref={outline}
          className={
            isSelecting && isOutlined
              ? "display__outline display__outline--shown"
              : "display__outline"
          }
          aria-hidden="true"
        />
        {script === "" && <p className="display__waiting">{BUILDING_TEXT}</p>}
        <canvas
          ref={canvas}
          className={`display__screen display__screen--${mode}`}
          tabIndex={isSelecting ? -1 : 0}
          role={isSelecting ? "img" : "application"}
          aria-label={
            isSelecting
              ? "Zen screen. Click a row to select it."
              : "Zen screen. Use the arrow keys, Enter and Escape."
          }
          onPointerMove={(event) => {
            if (isSelecting) showOutline(readPoint(event));
          }}
          onPointerLeave={() => setIsOutlined(false)}
          onClick={(event) => {
            if (!isSelecting) return;
            if (!onPick(pickAt(layout.current, readPoint(event)))) setIsOutlined(false);
          }}
          onWheel={(event) => {
            if (!isSelecting) return;
            wheel.current += event.deltaY;
            if (Math.abs(wheel.current) < WHEEL_STEP) return;
            onStep(wheel.current > 0 ? 1 : -1);
            wheel.current = 0;
          }}
          onKeyDown={(event) => {
            const button = KEY_BUTTONS[event.key];
            if (isSelecting || button === undefined || event.metaKey || event.ctrlKey) return;
            event.preventDefault();
            event.stopPropagation();
            zen.current?.tap(button);
          }}
        />
      </div>
      {!isSelecting && (
        <div className="display__controls">
          <div className="display__pads" role="group" aria-label="Controller buttons">
            {PAD_BUTTONS.map((pad) => (
              <Button
                key={pad.button}
                tone="raised"
                className="display__pad"
                onClick={() => zen.current?.tap(pad.button)}
              >
                {pad.label}
              </Button>
            ))}
          </div>
          <div className="display__actions">
            <Button
              tone="quiet"
              onClick={() => {
                if (zen.current !== null) openMenu(zen.current, file);
              }}
            >
              Open menu
            </Button>
            <Button tone="quiet" onClick={() => restartFrom("boot")}>
              Restart
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
