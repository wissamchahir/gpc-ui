import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./resizer.css";

export const INITIAL_SCRIPT_HEIGHT = 260;
const MINIMUM_HEIGHT = 120;
const STAGE_MINIMUM = 240;
const KEYBOARD_STEP = 24;
const KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowUp: KEYBOARD_STEP,
  ArrowDown: -KEYBOARD_STEP,
};

type Drag = { readonly pointer: number; readonly height: number; readonly available: number };

type ResizerProperties = { height: number; onChange: (height: number) => void };

const findMaximumHeight = (available: number): number =>
  Math.max(MINIMUM_HEIGHT, available - STAGE_MINIMUM);

const clampHeight = (height: number, available: number): number =>
  Math.round(Math.min(Math.max(height, MINIMUM_HEIGHT), findMaximumHeight(available)));

const measureAvailable = (element: HTMLElement): number =>
  element.parentElement?.getBoundingClientRect().height ?? window.innerHeight;

export function Resizer({ height, onChange }: ResizerProperties) {
  const drag = useRef<Drag | null>(null);
  const [separator, setSeparator] = useState<HTMLDivElement | null>(null);
  const [available, setAvailable] = useState<number | null>(null);
  useEffect(() => {
    const parent = separator?.parentElement;
    if (parent === null || parent === undefined) return;
    const observer = new ResizeObserver(() => setAvailable(parent.getBoundingClientRect().height));
    observer.observe(parent);
    return () => observer.disconnect();
  }, [separator]);
  return (
    <div
      ref={setSeparator}
      className="resizer"
      role="separator"
      aria-orientation="horizontal"
      aria-label="Resize the script"
      aria-valuenow={height}
      aria-valuemin={MINIMUM_HEIGHT}
      aria-valuemax={available === null ? undefined : findMaximumHeight(available)}
      tabIndex={0}
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          pointer: event.clientY,
          height,
          available: measureAvailable(event.currentTarget),
        };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (start !== null)
          onChange(clampHeight(start.height + start.pointer - event.clientY, start.available));
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        const step = KEY_STEPS[event.key];
        if (step === undefined) return;
        event.preventDefault();
        onChange(clampHeight(height + step, measureAvailable(event.currentTarget)));
      }}
    />
  );
}
