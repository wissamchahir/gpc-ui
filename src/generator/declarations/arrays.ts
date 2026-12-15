import { STORED_MAXIMUM, STORED_MINIMUM } from "../menu/limits.ts";

const BYTE_TYPES = [
  { name: "uint8", minimum: 0, maximum: 255 },
  { name: "int8", minimum: -128, maximum: 127 },
];
const MENU_TYPES = [...BYTE_TYPES, { name: "uint16", minimum: 0, maximum: 65535 }];
const GAUGE_TYPES = [
  ...BYTE_TYPES,
  { name: "int16", minimum: STORED_MINIMUM, maximum: STORED_MAXIMUM },
];
const EMPTY_NUMBERS: readonly number[] = [0];
const EMPTY_STRINGS: readonly string[] = [""];

function chooseIntegerType(values: readonly (number | undefined)[], fit: "menu" | "gauge"): string {
  const types = fit === "menu" ? MENU_TYPES : GAUGE_TYPES;
  const fallback = fit === "menu" ? "int16" : "int32";
  return (
    types.find(({ minimum, maximum }) =>
      values.every((value) => value !== undefined && value >= minimum && value <= maximum),
    )?.name ?? fallback
  );
}

function buildArray(
  name: string,
  type: string,
  values: readonly (string | number | undefined)[],
): string {
  return `const ${type} ${name}[] = {${values.join(", ")}};`;
}

export function buildNumberArray(
  name: string,
  values: readonly (number | undefined)[],
  type: "menu" | "gauge" | "uint8" | "int8" = "menu",
): string {
  const integerType = type === "menu" || type === "gauge" ? chooseIntegerType(values, type) : type;
  return buildArray(name, integerType, values.length ? values : EMPTY_NUMBERS);
}

export const buildByteArray = (name: string, values: readonly number[]) =>
  buildArray(name, "uint8", values);

const measureLengths = (values: readonly string[]) => values.map((value) => value.length);

export const buildLengthArray = (name: string, values: readonly string[]) =>
  buildNumberArray(name, measureLengths(values), "uint8");

export const buildFittedLengthArray = (name: string, values: readonly string[]) =>
  buildNumberArray(name, measureLengths(values));

export const buildStringArray = (name: string, values: readonly string[]) =>
  buildArray(
    name,
    "string",
    (values.length ? values : EMPTY_STRINGS).map((value) => JSON.stringify(value)),
  );
