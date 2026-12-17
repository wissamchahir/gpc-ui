import type { PartInput } from "gpc-ui/generator/canvas/schema.ts";
import { HEART } from "../catalog/templates.ts";

export type PartKind = PartInput["kind"];

const ORIGIN = { x: 0, y: 0 };
export const LETTERING = { font: "small", invert: false } as const;
export const BAR_SIZE = { width: 32, height: 6 };

export const TEMPLATES = {
  text: { kind: "text", ...ORIGIN, text: "Text", ...LETTERING },
  picture: { kind: "picture", ...ORIGIN, pixels: HEART },
  box: { kind: "box", ...ORIGIN, width: 24, height: 16, filled: false },
  line: { kind: "line", ...ORIGIN, toX: 31, toY: 0 },
  circle: { kind: "circle", ...ORIGIN, radius: 8, filled: false },
  value: { kind: "value", ...ORIGIN, source: "script", ...LETTERING },
  level: { kind: "level", ...ORIGIN, input: "L2", show: "number", ...LETTERING },
} satisfies { [Kind in PartKind]: Extract<PartInput, { kind: Kind }> };

export const LABELS: Record<PartKind, string> = {
  text: "Text",
  picture: "Picture",
  box: "Box",
  line: "Line",
  circle: "Circle",
  value: "Value",
  level: "Level",
};
