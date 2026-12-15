import { ANALYSIS_CODES } from "./codes.ts";
import {
  SIGNED_BYTE_MAXIMUM,
  SIGNED_BYTE_MINIMUM,
  SIGNED_DOUBLE_WORD_MAXIMUM,
  SIGNED_DOUBLE_WORD_MINIMUM,
  SIGNED_WORD_MAXIMUM,
  SIGNED_WORD_MINIMUM,
  UNSIGNED_BYTE_MAXIMUM,
  UNSIGNED_WORD_MAXIMUM,
} from "../integer/limits.ts";
import { BITS_PER_BYTE } from "../integer/arithmetic.ts";
import type { ConstantType, ConstantValue, Position, TopLevel } from "../ast.ts";
import { LAST_GLYPH_CODE } from "../../simulator/display/font.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";
import { POOL_BASE } from "../../simulator/program.ts";
import type { ConstantData, PoolRecord } from "../../simulator/program.ts";
import type { ConstantEvaluator } from "./evaluate-constant.ts";
import type { ExpressionChecker } from "./expressions.ts";
import type { Reporter } from "./report.ts";
import type { Symbols } from "./symbols.ts";

type ConstantDeclaration = Extract<TopLevel, { kind: "const" }>;

const DEPRECATED_TYPE_CODES: Readonly<Record<string, string>> = {
  int: ANALYSIS_CODES.deprecatedIntArray,
  char: ANALYSIS_CODES.deprecatedCharArray,
  byte: ANALYSIS_CODES.deprecatedByteArray,
};
const FIT_CODES = {
  int8: ANALYSIS_CODES.signedByteConstant,
  uint8: ANALYSIS_CODES.unsignedByteConstant,
  int16: ANALYSIS_CODES.signedWordConstant,
  uint16: ANALYSIS_CODES.unsignedWordConstant,
} as const;

const ADT_VALUE_COUNT = 11;
const IMAGE_HEADER_LENGTH = 2;

const NUMERIC_RANGES: Readonly<Partial<Record<ConstantType, readonly [number, number]>>> = {
  int8: [SIGNED_BYTE_MINIMUM, SIGNED_BYTE_MAXIMUM],
  uint8: [0, UNSIGNED_BYTE_MAXIMUM],
  int16: [SIGNED_WORD_MINIMUM, SIGNED_WORD_MAXIMUM],
  uint16: [0, UNSIGNED_WORD_MAXIMUM],
  int32: [SIGNED_DOUBLE_WORD_MINIMUM, SIGNED_DOUBLE_WORD_MAXIMUM],
};

const readArray = (value: ConstantValue): ConstantValue[] | null =>
  Array.isArray(value) ? value : null;

export function createConstantPool({
  declareName,
  evaluateConstant,
  checkConstantExpression,
  reportError,
  reportWarning,
}: Pick<Symbols, "declareName"> &
  Pick<ConstantEvaluator, "evaluateConstant"> &
  Pick<ExpressionChecker, "checkConstantExpression"> &
  Reporter) {
  const pool: PoolRecord[] = [];
  const constantDataEntries: ConstantData[] = [];

  function allocateConstantData(
    type: ConstantType,
    name: string,
    dimensions: number[],
    values: number[],
    records: PoolRecord[],
    node: Position,
  ): ConstantData {
    const address = POOL_BASE + pool.length;
    pool.push(...records);
    const data: ConstantData = {
      name,
      type,
      dimensions,
      values,
      address,
      isUsed: false,
      line: node.line,
      column: node.column,
    };
    constantDataEntries.push(data);
    return data;
  }

  function convertToNumber(declaration: ConstantDeclaration, value: ConstantValue): number {
    if (Array.isArray(value) || value.kind === "string") {
      reportError(
        ANALYSIS_CODES.nonconstantExpression,
        `Const array '${declaration.name}' values must be constant numbers`,
        declaration,
      );
      return 0;
    }
    const evaluated = evaluateConstant(value, null);
    if (evaluated === undefined) {
      reportError(
        ANALYSIS_CODES.nonconstantExpression,
        `The expression could not be computed at compile-time. All const array values must be possible to compute during compilation.`,
        declaration,
      );
      return 0;
    }
    return evaluated;
  }

  function declareNumericConstant(
    declaration: ConstantDeclaration,
    range: readonly [number, number],
  ): ConstantData | null {
    const data = allocateNumericData(declaration);
    if (!data) return null;

    const [minimum, maximum] = range;
    for (const value of data.values)
      if (value < minimum || value > maximum) {
        reportError(
          ANALYSIS_CODES.constantValueOutOfRange,
          `Value ${value} is out of range for type '${declaration.type}' (${minimum}..${maximum})`,
          declaration,
        );
        break;
      }
    warnAboutFit(declaration, data);
    return data;
  }

  function allocateNumericData(declaration: ConstantDeclaration): ConstantData | null {
    const entries = readArray(declaration.value);
    if (!entries) {
      return allocateConstantData(
        declaration.type,
        declaration.name,
        [],
        [convertToNumber(declaration, declaration.value)],
        [],
        declaration,
      );
    }
    if (entries.length === 0) {
      reportError(ANALYSIS_CODES.emptyConstantArray, "Const array must not be empty", declaration);
      return null;
    }
    if (declaration.dimensions === 2 || entries.every(Array.isArray)) {
      const rows = entries.map(readArray);
      if (!rows.every((row) => row !== null)) {
        reportError(
          ANALYSIS_CODES.invalidConstantArraySyntax,
          `Const array '${declaration.name}' mixes rows and values`,
          declaration,
        );
        return null;
      }
      rows.forEach((row, index) => {
        if (row.length === 0)
          reportError(
            ANALYSIS_CODES.emptyConstantArray,
            `Const array row ${index + 1} must not be empty`,
            declaration,
          );
      });
      const width = rows[0]?.length ?? 0;
      let hasUniformWidth = true;
      rows.forEach((row, index) => {
        if (row.length !== width) {
          hasUniformWidth = false;
          reportError(
            ANALYSIS_CODES.unevenConstantRows,
            `All rows must be the same size. Row ${index + 1} has ${row.length} values, expected ${width}`,
            declaration,
          );
        }
      });
      if (hasUniformWidth && width > 0)
        return allocateConstantData(
          declaration.type,
          declaration.name,
          [rows.length, width],
          rows.flatMap((row) => row.map((value) => convertToNumber(declaration, value))),
          [],
          declaration,
        );
      return null;
    }
    return allocateConstantData(
      declaration.type,
      declaration.name,
      [entries.length],
      entries.map((value) => convertToNumber(declaration, value)),
      [],
      declaration,
    );
  }

  function convertToText(declaration: ConstantDeclaration, value: ConstantValue): string {
    if (Array.isArray(value) || value.kind !== "string") {
      reportError(
        ANALYSIS_CODES.expectedConstantString,
        `Const string '${declaration.name}' needs string values`,
        declaration,
      );
      return "";
    }
    for (const character of value.value)
      if (character.charCodeAt(0) > LAST_GLYPH_CODE) {
        reportWarning(
          ANALYSIS_CODES.missingFontGlyph,
          `String '${declaration.name}' contains bytes with no OLED font glyph (supported range \\x20-\\x88): \\x${character.charCodeAt(0).toString(16)}`,
          declaration,
        );
        break;
      }
    return value.value;
  }

  function declareStringConstant(declaration: ConstantDeclaration): ConstantData | null {
    const entries = readArray(declaration.value);
    if (!entries)
      return allocateConstantData(
        "string",
        declaration.name,
        [],
        [],
        [{ kind: "string", text: convertToText(declaration, declaration.value) }],
        declaration,
      );
    if (entries.length === 0) {
      reportError(ANALYSIS_CODES.emptyConstantArray, "Const array must not be empty", declaration);
      return null;
    }
    return allocateConstantData(
      "string",
      declaration.name,
      [entries.length],
      [],
      entries.map((item): PoolRecord => ({
        kind: "string",
        text: convertToText(declaration, item),
      })),
      declaration,
    );
  }

  function convertToPoolRecord(declaration: ConstantDeclaration, value: ConstantValue): PoolRecord {
    const list = readArray(value);
    if (!list) {
      reportError(
        ANALYSIS_CODES.invalidConstantArraySyntax,
        `Const ${declaration.type} '${declaration.name}' needs braces`,
        declaration,
      );
      return { kind: "adt", bytes: [] };
    }
    const numbers = list.map((entry) => convertToNumber(declaration, entry));
    if (declaration.type === "ps5adt") {
      if (numbers.length !== ADT_VALUE_COUNT)
        reportError(
          ANALYSIS_CODES.wrongAdaptiveTriggerLength,
          `PS5ADT data must have exactly ${ADT_VALUE_COUNT} values, found ${numbers.length}`,
          declaration,
        );
      numbers.forEach((entry) => {
        if (entry < 0 || entry > UNSIGNED_BYTE_MAXIMUM)
          reportError(
            ANALYSIS_CODES.constantValueOutOfRange,
            `Value ${entry} is out of range for type 'uint8' (0..${UNSIGNED_BYTE_MAXIMUM})`,
            declaration,
          );
      });
      return { kind: "adt", bytes: numbers };
    }
    const width = numbers[0] ?? 0,
      height = numbers[1] ?? 0;
    const expectedLength = IMAGE_HEADER_LENGTH + Math.ceil((width * height) / BITS_PER_BYTE);
    if (numbers.length < 3)
      reportError(
        ANALYSIS_CODES.invalidImage,
        `Image data must have at least 3 values (width, height, pixels), found ${numbers.length}`,
        declaration,
      );
    else if (width < 1 || width > OLED_WIDTH)
      reportError(
        ANALYSIS_CODES.invalidImage,
        `Image width ${width} is out of range (1..${OLED_WIDTH})`,
        declaration,
      );
    else if (height < 1 || height > OLED_HEIGHT)
      reportError(
        ANALYSIS_CODES.invalidImage,
        `Image height ${height} is out of range (1..${OLED_HEIGHT})`,
        declaration,
      );
    else if (numbers.length !== expectedLength)
      reportError(
        ANALYSIS_CODES.invalidImage,
        `Image data has ${numbers.length} values, expected ${expectedLength} (${IMAGE_HEADER_LENGTH} + ceil(${width} * ${height} / ${BITS_PER_BYTE})`,
        declaration,
      );
    return { kind: "image", width, height, bytes: numbers.slice(IMAGE_HEADER_LENGTH) };
  }

  function declarePoolConstant(declaration: ConstantDeclaration): ConstantData | null {
    const entries = readArray(declaration.value);
    if (!entries) {
      reportError(
        ANALYSIS_CODES.invalidConstantArraySyntax,
        `Const ${declaration.type} '${declaration.name}' needs braces`,
        declaration,
      );
      return null;
    }
    if (declaration.dimensions === 0)
      return allocateConstantData(
        declaration.type,
        declaration.name,
        [],
        [],
        [convertToPoolRecord(declaration, entries)],
        declaration,
      );
    if (entries.length === 0) {
      reportError(ANALYSIS_CODES.emptyConstantArray, "Const array must not be empty", declaration);
      return null;
    }
    return allocateConstantData(
      declaration.type,
      declaration.name,
      [entries.length],
      [],
      entries.map((entry) => convertToPoolRecord(declaration, entry)),
      declaration,
    );
  }

  function declareConstant(declaration: ConstantDeclaration): void {
    if (declaration.deprecatedType) {
      const warning = DEPRECATED_TYPE_CODES[declaration.deprecatedType];
      reportWarning(
        warning,
        `Type '${declaration.deprecatedType}' is deprecated in const array declarations. Use '${declaration.type}' instead.`,
        declaration,
      );
    }
    const checkValues = (value: ConstantValue): void => {
      if (Array.isArray(value)) value.forEach(checkValues);
      else checkConstantExpression(value);
    };
    checkValues(declaration.value);
    const range = NUMERIC_RANGES[declaration.type];
    const created = range
      ? declareNumericConstant(declaration, range)
      : declaration.type === "string"
        ? declareStringConstant(declaration)
        : declarePoolConstant(declaration);
    const data: ConstantData = created ?? {
      name: declaration.name,
      type: declaration.type,
      dimensions: [1],
      values: [0],
      address: POOL_BASE,
      isUsed: true,
      line: declaration.line,
      column: declaration.column,
    };
    declareName(declaration.name, "const array", declaration, {
      symbolKind: "constantData",
      data,
    });
  }

  function warnAboutFit(
    declaration: Extract<TopLevel, { kind: "const" }>,
    data: ConstantData,
  ): void {
    if (declaration.type === "int8" || declaration.type === "uint8") return;
    const minimum = Math.min(...data.values),
      maximum = Math.max(...data.values);
    const canFit = (type: ConstantType): boolean => {
      const range = NUMERIC_RANGES[type];
      return range !== undefined && minimum >= range[0] && maximum <= range[1];
    };
    const candidates =
      declaration.type === "int32"
        ? (["int8", "uint8", "int16", "uint16"] as const)
        : (["int8", "uint8"] as const);
    const target = candidates.find(canFit);
    if (!target || target === declaration.type) return;
    const code = FIT_CODES[target];
    reportWarning(
      code,
      `Const array '${declaration.name}' uses ${declaration.type} but all values fit in ${target}. Consider using ${target} instead.`,
      declaration,
    );
  }

  return { pool, constantDataEntries, declareConstant };
}
