import { LIT } from "../pixel-field/pixels.ts";

export const ICON_SIZE = 8;

export function Bitmap({ rows }: { rows: readonly string[] }) {
  return (
    <svg
      viewBox={`0 0 ${ICON_SIZE} ${ICON_SIZE}`}
      className="icon-field__bitmap"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {rows.flatMap((row, y) =>
        [...row].map((pixel, x) =>
          pixel === LIT ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null,
        ),
      )}
    </svg>
  );
}
