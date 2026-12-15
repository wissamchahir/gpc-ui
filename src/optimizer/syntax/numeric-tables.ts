import {
  SIGNED_BYTE_MAXIMUM,
  SIGNED_BYTE_MINIMUM,
  UNSIGNED_BYTE_MAXIMUM,
  UNSIGNED_WORD_MAXIMUM,
} from "../../gpc/integer/limits.ts";
import { isNumber } from "./create-nodes.ts";
import type { ConstantValue, Expression, TopLevel } from "../../gpc/ast.ts";

type ConstantType = Extract<TopLevel, { kind: "const" }>["type"];

const NON_NUMERIC_TABLE_TYPES: ReadonlySet<ConstantType> = new Set(["image", "ps5adt"]);

export const isNumericTableType = (type: ConstantType): boolean =>
  !NON_NUMERIC_TABLE_TYPES.has(type);

export const getNumericValues = (value: ConstantValue): number[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const numbers = value.flatMap((item) =>
    !Array.isArray(item) && isNumber(item) ? [item.value] : [],
  );
  return numbers.length === value.length ? numbers : undefined;
};

export const getSmallestType = (values: number[]): "uint8" | "int8" | "uint16" | "int16" => {
  if (values.every((value) => value >= 0 && value <= UNSIGNED_BYTE_MAXIMUM)) return "uint8";
  if (values.every((value) => value >= SIGNED_BYTE_MINIMUM && value <= SIGNED_BYTE_MAXIMUM))
    return "int8";
  if (values.every((value) => value >= 0 && value <= UNSIGNED_WORD_MAXIMUM)) return "uint16";
  return "int16";
};

export function readFirstIndexValue(
  expression: Extract<Expression, { kind: "index" }>,
): number | string | undefined {
  const [position] = expression.index;
  if (!position) throw new Error(`${expression.name} is indexed without a position`);
  return position.kind === "number" || position.kind === "string" ? position.value : undefined;
}
