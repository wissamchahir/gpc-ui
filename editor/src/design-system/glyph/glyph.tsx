import "./glyph.css";

const GLYPH_PATHS = {
  plus: "M8 3.5v9M3.5 8h9",
  minus: "M3.5 8h9",
  remove: "M4.5 4.5l7 7m0-7-7 7",
  chevron: "M5 6.5 8 9.5l3-3",
  check: "m3.5 8.5 3 3 6-7",
  variable: "M5.5 4C4 5.5 4 10.5 5.5 12M10.5 4c1.5 1.5 1.5 6.5 0 8",
} as const;

const STROKE_WIDTH = 1.25;

type GlyphName = keyof typeof GLYPH_PATHS;

export function Glyph({ name }: { name: GlyphName }) {
  return (
    <svg className="glyph" viewBox="0 0 16 16" aria-hidden="true">
      <path d={GLYPH_PATHS[name]} fill="none" stroke="currentColor" strokeWidth={STROKE_WIDTH} />
    </svg>
  );
}
