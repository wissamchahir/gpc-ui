import { MAXIMUM_ICON_SIZE } from "../limits.ts";
import type { Path } from "../problem.ts";
import type { Reader } from "../reader.ts";

export const CUSTOM_ICON_PREFIX = "custom:";
export const ICON_SIZE = 8;
export const SYMBOL_WIDTH = 11;
const INVALID_ICON_PIXEL_PATTERN = /[^#.]/;
const DRAW_ICON_MESSAGE =
  "Draw the icon as a list of rows, using # for a lit pixel and . for a dark one.";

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

export function readIcon(reader: Reader, given: string | string[], where: Path): number {
  const {
    reportProblem,
    content: { icons },
  } = reader;
  const iconPath = [...where, "icon"];
  const [firstRow] = Array.isArray(given) ? given : [];
  if (!Array.isArray(given) || firstRow === undefined) {
    reportProblem(iconPath, DRAW_ICON_MESSAGE);
    return -1;
  }
  if (given.length > MAXIMUM_ICON_SIZE || firstRow.length > MAXIMUM_ICON_SIZE)
    reportProblem(
      iconPath,
      `The icon is ${firstRow.length} by ${given.length}, and only ${MAXIMUM_ICON_SIZE} by ${MAXIMUM_ICON_SIZE} fit. Make it smaller.`,
    );
  if (given.some((row) => row.length !== firstRow.length))
    reportProblem(iconPath, "Give every row of the icon the same length.");
  if (given.some((row) => INVALID_ICON_PIXEL_PATTERN.test(row)))
    reportProblem(iconPath, DRAW_ICON_MESSAGE);
  icons.push({ rows: [firstRow, ...given.slice(1)] });
  return icons.length - 1;
}
