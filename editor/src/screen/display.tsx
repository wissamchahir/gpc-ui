import { useRef, useState } from "react";
import type { Editor } from "../document/use-editor.ts";
import { readPoint } from "./read-point.ts";
import { usePartMovement } from "./use-part-movement.ts";
import { KEY_BUTTONS } from "./buttons.ts";
import { findOutline, pickAt, type Area, type Point, type ScreenPick } from "./layout.ts";
import type { Mode } from "./mode.ts";
import type { StepDirection } from "./navigation.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./size.ts";
import type { ZenView } from "./use-zen.ts";
import "./display.css";

type DisplayProperties = {
  view: ZenView;
  editor: Editor | null;
  isWaiting: boolean;
  mode: Mode;
  label: string;
  onPick: (pick: ScreenPick) => boolean;
  onStep: (direction: StepDirection) => void;
  onPlay: () => void;
};

const WHEEL_STEP = 40;
const SIZE_LABEL = `${SCREEN_WIDTH} × ${SCREEN_HEIGHT}`;
const PERCENT = 100;
const BUILDING_TEXT = "Building…";
const CANVAS_DESCRIPTION =
  "Zen screen. Drag a part or use the arrow keys to move it. Hold Shift to move eight pixels.";
const DESCRIPTION =
  "Zen screen. Click a row to select it. Use a controller, or the arrow keys, Enter and Escape, to play.";

const toPercent = (value: number, total: number): string => `${(value / total) * PERCENT}%`;

function placeOutline(element: HTMLElement, area: Area): void {
  element.style.setProperty("--outline-top", toPercent(area.top, SCREEN_HEIGHT));
  element.style.setProperty("--outline-height", toPercent(area.height, SCREEN_HEIGHT));
  element.style.setProperty("--outline-left", toPercent(area.left, SCREEN_WIDTH));
  element.style.setProperty("--outline-width", toPercent(area.width, SCREEN_WIDTH));
}

export function Display(properties: DisplayProperties) {
  const { view, editor, isWaiting, mode, label, onPick, onStep, onPlay } = properties;
  const outline = useRef<HTMLSpanElement>(null);
  const wheel = useRef(0);
  const [isOutlined, setIsOutlined] = useState(false);
  const isSelecting = mode === "select";
  const canvas = isSelecting ? editor?.canvas : null;
  const bounds = canvas?.selected?.placement?.bounds;
  const movement = usePartMovement(canvas ? editor : null);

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
            isSelecting && !canvas && isOutlined
              ? "display__outline display__outline--shown"
              : "display__outline"
          }
          aria-hidden="true"
        />
        {bounds && (
          <span
            className="display__selection"
            aria-hidden="true"
            style={{
              left: toPercent(bounds.x, SCREEN_WIDTH),
              top: toPercent(bounds.y, SCREEN_HEIGHT),
              width: toPercent(bounds.width, SCREEN_WIDTH),
              height: toPercent(bounds.height, SCREEN_HEIGHT),
            }}
          />
        )}
        {isWaiting && <p className="display__waiting">{BUILDING_TEXT}</p>}
        <canvas
          ref={view.canvas}
          className={`display__screen display__screen--${canvas ? "canvas" : mode}`}
          tabIndex={canvas ? -1 : 0}
          role={canvas ? "img" : "application"}
          aria-label={canvas ? CANVAS_DESCRIPTION : DESCRIPTION}
          onPointerDown={movement.begin}
          onLostPointerCapture={movement.finish}
          onPointerMove={(event) => {
            if (canvas) movement.move(event);
            else if (isSelecting) showOutline(readPoint(event));
          }}
          onPointerLeave={() => setIsOutlined(false)}
          onClick={(event) => {
            if (!isSelecting || canvas) return;
            if (!onPick(pickAt(view.layout.current, readPoint(event)))) setIsOutlined(false);
          }}
          onWheel={(event) => {
            if (!isSelecting || canvas) return;
            wheel.current += event.deltaY;
            if (Math.abs(wheel.current) < WHEEL_STEP) return;
            onStep(wheel.current > 0 ? 1 : -1);
            wheel.current = 0;
          }}
          onKeyDown={(event) => {
            if (canvas) return;
            const button = KEY_BUTTONS[event.key];
            if (button === undefined || event.metaKey || event.ctrlKey) return;
            event.preventDefault();
            event.stopPropagation();
            view.zen.current?.tap(button);
            onPlay();
          }}
        />
      </div>
    </div>
  );
}
