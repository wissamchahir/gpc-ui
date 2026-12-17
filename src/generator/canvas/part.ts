import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";
import { buildNumberArray, buildStringArray } from "../declarations/arrays.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { buildImageRecord } from "../declarations/image-record.ts";
import type { LibraryPart } from "../library/part.ts";
import { TEXT_SIZES } from "../menu/model.ts";
import { convertToConstantCase } from "../options/catalog.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { buildLiveTables, isLive } from "./live.ts";
import { partSchema, type Part } from "./schema.ts";

const KINDS = partSchema.options.map((option) =>
  "shape" in option ? option.shape.kind.value : option.options[0].shape.kind.value,
);
const SCREENS = ["splash", "welcome", "status", "screenSaver"] as const;

function listStarts(lengths: number[]) {
  const starts = [0];
  let total = 0;
  for (const length of lengths) {
    total += length;
    starts.push(total);
  }
  return starts;
}

function listOffsets(parts: readonly Part[]) {
  const counts = new Map<Part["kind"], number>();
  let reading = 0;
  return parts.map((part) => {
    if (isLive(part)) return reading++;
    const { kind } = part;
    const offset = counts.get(kind) ?? 0;
    counts.set(kind, offset + 1);
    return offset;
  });
}

function buildTables(menu: ResolvedMenu) {
  const canvases = SCREENS.map((screen) => menu.model[screen]?.parts ?? []);
  const parts = canvases.flat();
  const texts = parts.filter((part) => part.kind === "text");
  const pictures = parts
    .filter((part) => part.kind === "picture")
    .map((part) => buildImageRecord(part.pixels).record);
  const boxes = parts.filter((part) => part.kind === "box");
  const lines = parts.filter((part) => part.kind === "line");
  const circles = parts.filter((part) => part.kind === "circle");
  return [
    ...buildEnumDefines("CANVAS", SCREENS.map(convertToConstantCase)),
    `define CANVAS_TOUCH = ${GENERATED_CONSTANTS.PS5_TOUCH};`,
    buildNumberArray("CANVAS_START", listStarts(canvases.map((canvas) => canvas.length))),
    buildNumberArray(
      "READING_FIRST",
      listStarts(canvases.map((canvas) => canvas.filter(isLive).length)),
    ),
    ...buildLiveTables(menu, parts.filter(isLive)),
    ...buildEnumDefines("CANVAS", KINDS),
    ...KINDS.map(
      (kind) =>
        `define HAS_CANVAS_${kind.toUpperCase()} = ${encodeFlag(parts.some((part) => part.kind === kind))};`,
    ),
    buildNumberArray(
      "CANVAS_KIND",
      parts.map((part) => KINDS.indexOf(part.kind)),
    ),
    buildNumberArray("CANVAS_OFFSET", listOffsets(parts)),
    buildNumberArray(
      "CANVAS_X",
      parts.map((part) => part.x),
    ),
    buildNumberArray(
      "CANVAS_Y",
      parts.map((part) => part.y),
    ),
    buildStringArray(
      "CANVAS_STRINGS",
      texts.map((part) => part.text),
    ),
    buildNumberArray(
      "CANVAS_FONT",
      texts.map((part) => TEXT_SIZES.indexOf(part.font)),
    ),
    buildNumberArray(
      "CANVAS_INK",
      texts.map((part) => encodeFlag(!part.invert)),
    ),
    `const image CANVAS_IMAGES[] = { ${pictures.length ? pictures.join(", ") : buildImageRecord([]).record} };`,
    buildNumberArray(
      "CANVAS_WIDTH",
      boxes.map((part) => part.width),
    ),
    buildNumberArray(
      "CANVAS_HEIGHT",
      boxes.map((part) => part.height),
    ),
    buildNumberArray(
      "CANVAS_BOX_FILLED",
      boxes.map((part) => encodeFlag(part.filled)),
    ),
    buildNumberArray(
      "CANVAS_TO_X",
      lines.map((part) => part.toX),
    ),
    buildNumberArray(
      "CANVAS_TO_Y",
      lines.map((part) => part.toY),
    ),
    buildNumberArray(
      "CANVAS_RADIUS",
      circles.map((part) => part.radius),
    ),
    buildNumberArray(
      "CANVAS_CIRCLE_FILLED",
      circles.map((part) => encodeFlag(part.filled)),
    ),
  ];
}

export const canvasPart: LibraryPart = {
  name: "canvas",
  file: "canvas/library",
  isUsed: (menu) => SCREENS.some((screen) => menu.model[screen] !== null),
  buildHeader: buildTables,
  placeholders: [],
};
