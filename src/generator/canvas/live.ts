import { buildNumberArray, buildStringArray } from "../declarations/arrays.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { findItemSlot } from "../items/slots.ts";
import { countReadingCharacters } from "./place.ts";
import { TEXT_SIZES } from "../menu/model.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { isStick, readInput } from "./level.ts";
import type { Part } from "./schema.ts";

type Live = Extract<Part, { kind: "value" | "level" }>;

const KINDS = [
  "script",
  "profile",
  "options",
  "several",
  "number",
  "range",
  "input",
  "bar",
] as const;
const MAXIMUM_LEVEL = 100;

export const isLive = (part: Part): part is Live => part.kind === "level" || part.kind === "value";

function readSource(part: Live, menu: ResolvedMenu) {
  if (part.kind === "level")
    return {
      kind: part.show === "bar" ? "bar" : "input",
      index: readInput(part),
      minimum: isStick(part) ? -MAXIMUM_LEVEL : 0,
      maximum: MAXIMUM_LEVEL,
    } as const;
  const { value } = part;
  if (!("setting" in value))
    return { kind: value.kind, index: 0, minimum: 0, maximum: value.texts.length - 1 };
  const { setting } = value;
  const item = menu.items.findIndex((entry) => entry.setting === setting);
  return {
    kind: value.kind,
    index: findItemSlot(menu.items, item),
    minimum: setting.minimum,
    maximum: setting.maximum,
  };
}

export function buildLiveTables(menu: ResolvedMenu, parts: readonly Live[]) {
  const sources = parts.map((part) => readSource(part, menu));
  const texts: string[] = [];
  const units: number[] = [];
  const textStarts = parts.map((part) => {
    const start = texts.length;
    if (part.kind === "value" && "texts" in part.value) {
      const limit = countReadingCharacters(part);
      for (const text of part.value.texts) texts.push(text.slice(0, limit));
    }
    return start;
  });
  const numbers = parts.map((part) =>
    part.kind === "value" && !("texts" in part.value) ? part.value.setting : null,
  );
  const unitStarts = numbers.map((setting) => {
    const start = units.length;
    if (setting) for (const character of setting.unit) units.push(character.charCodeAt(0));
    return start;
  });
  return [
    ...buildEnumDefines("READING", KINDS),
    ...KINDS.map(
      (kind) =>
        `define HAS_READING_${kind.toUpperCase()} = ${encodeFlag(sources.some((source) => source.kind === kind))};`,
    ),
    `define MAXIMUM_LEVEL = ${MAXIMUM_LEVEL};`,
    buildNumberArray(
      "READING_KIND",
      sources.map(({ kind }) => KINDS.indexOf(kind)),
    ),
    buildNumberArray(
      "READING_INDEX",
      sources.map(({ index }) => index),
    ),
    buildNumberArray(
      "READING_MINIMUM",
      sources.map(({ minimum }) => minimum),
    ),
    buildNumberArray(
      "READING_MAXIMUM",
      sources.map(({ maximum }) => maximum),
    ),
    buildNumberArray(
      "READING_FONT",
      parts.map((part) => ("font" in part ? TEXT_SIZES.indexOf(part.font) : 0)),
    ),
    buildNumberArray(
      "READING_INK",
      parts.map((part) => encodeFlag("invert" in part && !part.invert)),
    ),
    buildNumberArray(
      "READING_LIMIT",
      parts.map((part) => ("font" in part ? countReadingCharacters(part) : 0)),
    ),
    buildNumberArray(
      "READING_WIDTH",
      parts.map((part) => ("width" in part ? part.width : 0)),
    ),
    buildNumberArray(
      "READING_HEIGHT",
      parts.map((part) => ("height" in part ? part.height : 0)),
    ),
    buildStringArray("READING_TEXT", texts),
    buildNumberArray("READING_START", textStarts),
    buildNumberArray(
      "READING_DECIMALS",
      numbers.map((setting) => setting?.decimals ?? 0),
    ),
    buildNumberArray("READING_UNIT_START", unitStarts),
    buildNumberArray(
      "READING_UNIT_LENGTH",
      numbers.map((setting) => setting?.unit.length ?? 0),
    ),
    buildNumberArray("READING_UNIT", units),
  ];
}
