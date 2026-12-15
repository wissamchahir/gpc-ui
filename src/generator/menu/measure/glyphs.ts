import type { Controller } from "../model.ts";

const PLAYSTATION: Readonly<Record<string, string>> = {
  cross: "\x7f",
  circle: "\x80",
  square: "\x81",
  triangle: "\x82",
  up: "\x83",
  down: "\x84",
  left: "\x85",
  right: "\x86",
  options: "\x88",
  l1: "L1",
  r1: "R1",
  l2: "L2",
  r2: "R2",
};
const XBOX: Readonly<Record<string, string>> = {
  ...PLAYSTATION,
  cross: "A",
  circle: "B",
  square: "X",
  triangle: "Y",
  l1: "LB",
  r1: "RB",
  l2: "LT",
  r2: "RT",
};
const ALIASES: Readonly<Record<string, string>> = {
  a: "cross",
  b: "circle",
  x: "square",
  y: "triangle",
  lb: "l1",
  rb: "r1",
  lt: "l2",
  rt: "r2",
  menu: "options",
};
export const GLYPH_TOKEN_PATTERN = /\{([A-Za-z0-9_]+)\}/;
export const NAMES = Object.keys(PLAYSTATION);

export function expandGlyphs(text: string, controller: Controller): string {
  const table = controller === "xbox" ? XBOX : PLAYSTATION;
  return text.replace(new RegExp(GLYPH_TOKEN_PATTERN, "g"), (whole, name: string) => {
    const key = ALIASES[name.toLowerCase()] ?? name.toLowerCase();
    return table[key] ?? whole;
  });
}
