import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import "./resizer.css";

const MINIMUM_HEIGHT = 120;
const STAGE_MINIMUM = 240;
const KEYBOARD_STEP = 24;
const KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowUp: KEYBOARD_STEP,
  ArrowDown: -KEYBOARD_STEP,
};

type ResizeStart = {
  readonly pointer: number;
  readonly height: number;
  readonly available: number;
};

type ResizerProperties = {
  height: number;
  area: RefObject<HTMLElement | null>;
  onChange: (height: number) => void;
};

const findMaximumHeight = (available: number): number =>
  Math.max(MINIMUM_HEIGHT, available - STAGE_MINIMUM);

const clampHeight = (height: number, available: number): number =>
  Math.round(Math.min(Math.max(height, MINIMUM_HEIGHT), findMaximumHeight(available)));

const measureAvailable = (area: RefObject<HTMLElement | null>): number =>
  area.current?.getBoundingClientRect().height ?? window.innerHeight;

export function Resizer({ height, area, onChange }: ResizerProperties) {
  const resize = useRef<ResizeStart | null>(null);
  const [available, setAvailable] = useState<number | null>(null);
  useEffect(() => {
    const element = area.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setAvailable(element.getBoundingClientRect().height));
    observer.observe(element);
    return () => observer.disconnect();
  }, [area]);
  return (
    <div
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
        resize.current = {
          pointer: event.clientY,
          height,
          available: measureAvailable(area),
        };
      }}
      onPointerMove={(event) => {
        const start = resize.current;
        if (start !== null)
          onChange(clampHeight(start.height + start.pointer - event.clientY, start.available));
      }}
      onLostPointerCapture={() => {
        resize.current = null;
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        const step = KEY_STEPS[event.key];
        if (step === undefined) return;
        event.preventDefault();
        onChange(clampHeight(height + step, measureAvailable(area)));
      }}
    />
  );
}
