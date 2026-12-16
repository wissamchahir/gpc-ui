import { useRef, useState, type MouseEvent } from "react";
import type { MenuFile } from "../document/menu-file.ts";
import { KEY_BUTTONS } from "./buttons.ts";
import { findOutline, pickAt, type Area, type Point, type ScreenPick } from "./layout.ts";
import type { Mode } from "./mode.ts";
import type { StepDirection } from "./navigation.ts";
import { PlayControls } from "./play-controls.tsx";
import type { CompileCache, ZenFocus } from "./simulator.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./size.ts";
import { useZen } from "./use-zen.ts";
import "./display.css";

type DisplayProperties = {
  script: string | null;
  file: MenuFile;
  focus: ZenFocus;
  cursor: readonly number[];
  mode: Mode;
  label: string;
  compileProgram: CompileCache;
  onPick: (pick: ScreenPick) => boolean;
  onStep: (direction: StepDirection) => void;
};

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

export function Display(properties: DisplayProperties) {
  const { script, file, focus, cursor, mode, label, compileProgram, onPick, onStep } = properties;
  const outline = useRef<HTMLSpanElement>(null);
  const wheel = useRef(0);
  const [isOutlined, setIsOutlined] = useState(false);
  const isSelecting = mode === "select";
  const view = useZen({ script, file, focus, cursor, mode, compileProgram });

  const showOutline = (point: Point) => {
    if (outline.current === null) return;
    placeOutline(
      outline.current,
      findOutline(view.layout.current, pickAt(view.layout.current, point)),
    );
    setIsOutlined(true);
  };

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
        {script === null && <p className="display__waiting">{BUILDING_TEXT}</p>}
        <canvas
          ref={view.canvas}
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
            if (!onPick(pickAt(view.layout.current, readPoint(event)))) setIsOutlined(false);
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
            view.zen.current?.tap(button);
          }}
        />
      </div>
      {!isSelecting && <PlayControls zen={view.zen} file={file} onRestart={view.restart} />}
    </div>
  );
}
