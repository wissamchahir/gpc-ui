import { MAXIMUM_ICON_SIZE } from "../limits.ts";
import type { Reader } from "../reader.ts";

export const CUSTOM_ICON_PREFIX = "custom:";
export const ICON_SIZE = 8;
export const SYMBOL_WIDTH = 11;
const INVALID_ICON_PIXEL_PATTERN = /[^#.]/;

export const ICONS: Readonly<Record<string, readonly string[]>> = {
  crosshair: [
    "...##...",
    "..#..#..",
    ".#....#.",
    "##.##.##",
    "##.##.##",
    ".#....#.",
    "..#..#..",
    "...##...",
  ],
  gun: [
    "........",
    "########",
    "########",
    "#####...",
    "..###...",
    "..##....",
    "..##....",
    "........",
  ],
  plane: [
    "...##...",
    "...##...",
    "#..##..#",
    "########",
    "########",
    "...##...",
    "..####..",
    "..#..#..",
  ],
  car: [
    "........",
    "...###..",
    "..#####.",
    "########",
    "########",
    ".##..##.",
    ".##..##.",
    "........",
  ],
  person: [
    "...##...",
    "..####..",
    "...##...",
    ".######.",
    "#.####.#",
    "..#..#..",
    "..#..#..",
    ".##..##.",
  ],
  gear: [
    "...##...",
    ".#.##.#.",
    "..####..",
    "###..###",
    "###..###",
    "..####..",
    ".#.##.#.",
    "...##...",
  ],
  bolt: [
    "...####.",
    "..####..",
    ".####...",
    ".######.",
    "...###..",
    "..###...",
    "..##....",
    ".#......",
  ],
  eye: [
    "........",
    "........",
    "..####..",
    ".#.##.#.",
    "#..##..#",
    ".#.##.#.",
    "..####..",
    "........",
  ],
  shield: [
    "########",
    "#..##..#",
    "#..##..#",
    "#..##..#",
    ".#.##.#.",
    ".#....#.",
    "..#..#..",
    "...##...",
  ],
  star: [
    "...##...",
    "...##...",
    "########",
    ".######.",
    "..####..",
    "..#..#..",
    ".##..##.",
    ".#....#.",
  ],
};

function isCustomIconRow(row: string): boolean {
  return row.length <= ICON_SIZE && /^[#.]*$/.test(row);
}

export function encodeCustomIcon(rows: string[]): string | null {
  if (rows.length === 0 || rows.length > ICON_SIZE || !rows.every(isCustomIconRow)) return null;
  const width = Math.max(...rows.map((row) => row.length));
  const left = Math.floor((ICON_SIZE - width) / 2);
  const top = Math.floor((ICON_SIZE - rows.length) / 2);
  const grid = Array.from({ length: ICON_SIZE }, (_, rowIndex) => {
    const row = rows[rowIndex - top] ?? "";
    return (".".repeat(left) + row.padEnd(width, ".")).padEnd(ICON_SIZE, ".");
  });
  return CUSTOM_ICON_PREFIX + grid.join("/");
}

export function readIcon(reader: Reader, given: string | string[], where: string): number {
  const {
    reportProblem,
    content: { icons },
  } = reader;
  const [firstRow] = Array.isArray(given) ? given : [];
  if (!Array.isArray(given) || firstRow === undefined) {
    reportProblem(`${where} icon`, "give the icon as a list of rows, each a string of # and .");
    return -1;
  }
  if (given.length > MAXIMUM_ICON_SIZE || firstRow.length > MAXIMUM_ICON_SIZE)
    reportProblem(
      `${where} icon`,
      `an icon is at most ${MAXIMUM_ICON_SIZE} by ${MAXIMUM_ICON_SIZE}; this one is ${firstRow.length} by ${given.length}`,
    );
  if (given.some((row) => row.length !== firstRow.length))
    reportProblem(`${where} icon`, "every row of the icon must be the same length");
  if (given.some((row) => INVALID_ICON_PIXEL_PATTERN.test(row)))
    reportProblem(`${where} icon`, "draw the icon with # for a lit pixel and . for a dark one");
  icons.push({ rows: [firstRow, ...given.slice(1)] });
  return icons.length - 1;
}
