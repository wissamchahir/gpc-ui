import { clampInteger } from "../../gpc/integer/arithmetic.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";
import { countCharactersThatFit, FONT_CELL } from "../menu/measure/geometry.ts";
import { canDisplayCharacter } from "../menu/measure/text.ts";
import type { Problem } from "../menu/problem.ts";
import { isStick } from "./level.ts";
import { countValueCharacters } from "./value.ts";
import type { Part } from "./schema.ts";

const STICK_CHARACTERS = 4;
const BUTTON_CHARACTERS = 3;
const LAST_COLUMN = OLED_WIDTH - 1;
const LAST_ROW = OLED_HEIGHT - 1;
const MAXIMUM_RADIUS = Math.floor(Math.min(LAST_COLUMN, LAST_ROW) / 2);
const REPLACEMENT_CHARACTER = "?";

export interface Bounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Placement {
  readonly part: Part;
  readonly bounds: Bounds;
  readonly notes: readonly Problem[];
}

const fit = (value: number, minimum: number, maximum: number) =>
  clampInteger(Math.round(value), minimum, maximum);

type Reading = Extract<Part, { kind: "value" } | { kind: "level"; show: "number" }>;

export function countReadingCharacters(part: Reading) {
  if (part.kind === "level") return isStick(part) ? STICK_CHARACTERS : BUTTON_CHARACTERS;
  return Math.min(countValueCharacters(part.value), countCharactersThatFit(part.font));
}

function fitRectangle(part: Part, width: number, height: number) {
  const x = fit(part.x, 0, OLED_WIDTH - width);
  const y = fit(part.y, 0, OLED_HEIGHT - height);
  return { part: { ...part, x, y }, bounds: { x, y, width, height } };
}

function fitPart(part: Part): Omit<Placement, "notes"> {
  switch (part.kind) {
    case "text": {
      const cell = FONT_CELL[part.font];
      const text = [...part.text]
        .slice(0, countCharactersThatFit(part.font))
        .map((character) => (canDisplayCharacter(character) ? character : REPLACEMENT_CHARACTER))
        .join("");
      return fitRectangle({ ...part, text }, text.length * cell.width, cell.height);
    }
    case "picture": {
      const pixels = part.pixels.slice(0, OLED_HEIGHT).map((row) => row.slice(0, OLED_WIDTH));
      const width = Math.max(...pixels.map((row) => row.length));
      return fitRectangle({ ...part, pixels }, width, pixels.length);
    }
    case "value":
    case "level":
    case "box": {
      if ("font" in part) {
        const cell = FONT_CELL[part.font];
        return fitRectangle(part, countReadingCharacters(part) * cell.width, cell.height);
      }
      const width = fit(part.width, 1, OLED_WIDTH);
      const height = fit(part.height, 1, OLED_HEIGHT);
      return fitRectangle({ ...part, width, height }, width, height);
    }
    case "line": {
      const x = fit(part.x, 0, LAST_COLUMN);
      const y = fit(part.y, 0, LAST_ROW);
      const toX = fit(part.toX, 0, LAST_COLUMN);
      const toY = fit(part.toY, 0, LAST_ROW);
      return {
        part: { ...part, x, y, toX, toY },
        bounds: {
          x: Math.min(x, toX),
          y: Math.min(y, toY),
          width: Math.abs(x - toX) + 1,
          height: Math.abs(y - toY) + 1,
        },
      };
    }
    case "circle": {
      const radius = fit(part.radius, 1, MAXIMUM_RADIUS);
      const x = fit(part.x, radius, LAST_COLUMN - radius);
      const y = fit(part.y, radius, LAST_ROW - radius);
      const diameter = radius * 2 + 1;
      return {
        part: { ...part, x, y, radius },
        bounds: { x: x - radius, y: y - radius, width: diameter, height: diameter },
      };
    }
    default:
      return part satisfies never;
  }
}

function describeChanges(given: Part, placed: Part): Problem[] {
  const notes: Problem[] = [];
  const original: Record<string, unknown> = given;
  for (const [key, value] of Object.entries(placed)) {
    if (typeof value === "number" && value !== original[key])
      notes.push({ path: [key], message: `Set ${key} to ${value} to fit the screen.` });
  }
  if (
    given.kind === "value" &&
    countValueCharacters(given.value) > countCharactersThatFit(given.font)
  )
    notes.push({
      path: ["font"],
      message: `The Zen can show only ${countCharactersThatFit(given.font)} characters in this font.`,
    });
  if (given.kind === "text" && placed.kind === "text" && given.text !== placed.text)
    notes.push({ path: ["text"], message: `The Zen can show "${placed.text}" in this font.` });
  if (
    given.kind === "picture" &&
    (given.pixels.length > OLED_HEIGHT || given.pixels.some((row) => row.length > OLED_WIDTH))
  )
    notes.push({
      path: ["pixels"],
      message: `The picture was cropped to fit ${OLED_WIDTH} by ${OLED_HEIGHT} pixels.`,
    });
  return notes;
}

export function placePart(given: Part): Placement {
  const { part, bounds } = fitPart(given);
  return { part, bounds, notes: describeChanges(given, part) };
}
