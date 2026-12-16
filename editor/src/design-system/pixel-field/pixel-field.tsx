import { Button } from "@base-ui/react/button";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  LIT,
  DARK,
  centerPixels,
  cropPixels,
  hasNoLitPixel,
  invertPixels,
  isLitPixel,
  locatePixel,
  paintLine,
  type Cell,
  type Pixel,
  type Pixels,
} from "./pixels.ts";
import "./pixel-field.css";

const DARK_COLOR = "#000";
const LIT_COLOR = "#f5f5f5";
const SECONDARY_BUTTON = 2;

type Stroke = { readonly value: Pixel; rows: Pixels; last: Cell };

type PixelFieldProperties = {
  label: string;
  width: number;
  height: number;
  rows: Pixels | null;
  onChange: (rows: Pixels | null) => void;
};

export function PixelField({ label, width, height, rows, onChange }: PixelFieldProperties) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<Stroke | null>(null);
  const size = { width, height };
  const [frame, setFrame] = useState(() => centerPixels(rows ?? [], size));
  const isFrameOfRows = cropPixels(frame).join("\n") === (rows ?? []).join("\n");
  const current = isFrameOfRows ? frame : centerPixels(rows ?? [], size);
  const save = (next: Pixels) => {
    setFrame(next);
    const cropped = cropPixels(next);
    onChange(cropped.length === 0 ? null : cropped);
  };

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.fillStyle = DARK_COLOR;
    context.fillRect(0, 0, width, height);
    context.fillStyle = LIT_COLOR;
    current.forEach((row, y) =>
      [...row].forEach((pixel, x) => {
        if (pixel === LIT) context.fillRect(x, y, 1, 1);
      }),
    );
  }, [current, width, height]);

  const locate = (event: PointerEvent<HTMLCanvasElement>): Cell =>
    locatePixel(
      { x: event.clientX, y: event.clientY },
      event.currentTarget.getBoundingClientRect(),
      size,
    );

  const paint = (event: PointerEvent<HTMLCanvasElement>) => {
    const active = stroke.current;
    if (active === null) return;
    const cell = locate(event);
    const next = paintLine(active.rows, active.last, cell, active.value);
    active.last = cell;
    if (next === active.rows) return;
    active.rows = next;
    save(next);
  };

  const begin = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const isErasing =
      event.button === SECONDARY_BUTTON || event.altKey || isLitPixel(current, locate(event));
    stroke.current = { value: isErasing ? DARK : LIT, rows: current, last: locate(event) };
    paint(event);
  };

  return (
    <div className="pixel-field">
      <canvas
        ref={canvas}
        className="pixel-field__canvas"
        width={width}
        height={height}
        style={{ aspectRatio: `${width} / ${height}` }}
        role="img"
        aria-label={`${label}, ${width} by ${height} pixels`}
        onPointerDown={begin}
        onPointerMove={paint}
        onPointerUp={() => {
          stroke.current = null;
        }}
        onContextMenu={(event) => event.preventDefault()}
      />
      <div className="pixel-field__tools">
        <Button className="pixel-field__tool" onClick={() => save(invertPixels(current))}>
          Invert
        </Button>
        <Button
          className="pixel-field__tool"
          disabled={hasNoLitPixel(current)}
          focusableWhenDisabled
          onClick={() => save(centerPixels([], size))}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
