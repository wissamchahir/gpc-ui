import { LEXER_CODES } from "./codes.ts";
import { SIGNED_DOUBLE_WORD_MAXIMUM } from "../integer/limits.ts";
import type { Diagnostics } from "../diagnostics.ts";

type TokenKind = "identifier" | "number" | "string" | "punctuation" | "end";

export interface Token {
  readonly kind: TokenKind;
  readonly text: string;
  readonly value: number;
  readonly stringValue: string;
  readonly line: number;
  readonly column: number;
}

const THREE_CHARACTER_PUNCTUATION = ["<<=", ">>=", "&&=", "||=", "^^="];
const TWO_CHARACTER_PUNCTUATION = [
  "++",
  "--",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "&=",
  "|=",
  "^=",
  "<<",
  ">>",
  "<=",
  ">=",
  "==",
  "!=",
  "&&",
  "||",
  "^^",
  "->",
];
const MAXIMUM_HEX_VALUE = 0xffffffff;
const MAXIMUM_BINARY_DIGITS = 32;
const HEX_ESCAPE_LENGTH = 2;
const HEX_RADIX = 16;
const HEX_ESCAPE_PATTERN = new RegExp(`^[0-9a-fA-F]{${HEX_ESCAPE_LENGTH}}$`);
const HEX_INT_DIGITS = 8;
const THREE_CHARACTER_LENGTH = 3;
const TWO_CHARACTER_LENGTH = 2;
const PREFIX_LENGTH = 2;
const ONE_CHARACTER_PUNCTUATION = "+-*/%&|^~!<>=?:;,(){}[].";

const isWhitespace = (character: string): boolean =>
  character === " " ||
  character === "\t" ||
  character === "\r" ||
  character === "\n" ||
  character === "\uFEFF";

const formatHex = (value: number): string =>
  `0x${value.toString(HEX_RADIX).toUpperCase().padStart(HEX_INT_DIGITS, "0")}`;

export function lex(
  source: string,
  diagnostics: Diagnostics,
  onComment?: (line: number) => void,
): Token[] {
  const tokens: Token[] = [];
  let position = 0;
  let line = 1;
  let column = 1;
  const length = source.length;

  const peek = (offset = 0): string => source.charAt(position + offset);
  const advance = (): string => {
    const character = peek();
    position++;
    if (character === "\n") {
      line++;
      column = 1;
    } else column++;
    return character;
  };
  const push = (
    kind: TokenKind,
    text: string,
    startLine: number,
    startColumn: number,
    value = 0,
    stringValue = "",
  ): void => {
    tokens.push({ kind, text, value, stringValue, line: startLine, column: startColumn });
  };

  while (position < length) {
    const character = peek();
    if (isWhitespace(character)) advance();
    else if (character === "/" && peek(1) === "/") skipLineComment();
    else if (character === "/" && peek(1) === "*") skipBlockComment();
    else if (/[A-Za-z_]/.test(character)) lexIdentifier();
    else if (/[0-9]/.test(character) || (character === "." && /[0-9]/.test(peek(1)))) lexNumber();
    else if (character === '"') lexString();
    else lexPunctuation(character);
  }
  push("end", "", line, column);
  return tokens;

  function skipLineComment(): void {
    onComment?.(line);
    while (position < length && peek() !== "\n") advance();
  }

  function skipBlockComment(): void {
    onComment?.(line);
    const commentLine = line,
      commentColumn = column;
    advance();
    advance();
    let isClosed = false;
    while (position < length) {
      if (peek() === "*" && peek(1) === "/") {
        advance();
        advance();
        isClosed = true;
        break;
      }
      advance();
    }
    if (!isClosed)
      diagnostics.addError(
        LEXER_CODES.unterminatedComment,
        "Unterminated block comment.",
        commentLine,
        commentColumn,
      );
  }

  function lexIdentifier(): void {
    const startLine = line,
      startColumn = column;
    let text = "";
    while (position < length && /[A-Za-z0-9_]/.test(peek())) text += advance();
    push("identifier", text, startLine, startColumn);
  }

  function lexPunctuation(character: string): void {
    const startLine = line,
      startColumn = column;
    const threeCharacters = source.slice(position, position + THREE_CHARACTER_LENGTH);
    const twoCharacters = source.slice(position, position + TWO_CHARACTER_LENGTH);
    if (THREE_CHARACTER_PUNCTUATION.includes(threeCharacters)) {
      advance();
      advance();
      advance();
      push("punctuation", threeCharacters, startLine, startColumn);
      return;
    }
    if (TWO_CHARACTER_PUNCTUATION.includes(twoCharacters)) {
      advance();
      advance();
      push("punctuation", twoCharacters, startLine, startColumn);
      return;
    }
    if (ONE_CHARACTER_PUNCTUATION.includes(character)) {
      advance();
      push("punctuation", character, startLine, startColumn);
      return;
    }
    diagnostics.addWarning(
      LEXER_CODES.unexpectedCharacter,
      `Unexpected character '${character}' will be ignored.`,
      startLine,
      startColumn,
    );
    advance();
  }

  function lexNumber(): void {
    if (peek() === "0" && (peek(1) === "x" || peek(1) === "X")) lexHexNumber();
    else if (peek() === "0" && (peek(1) === "b" || peek(1) === "B") && /[01]/.test(peek(2)))
      lexBinaryNumber();
    else lexDecimalNumber();
  }

  function lexHexNumber(): void {
    const startLine = line,
      startColumn = column;
    let text = advance() + advance();
    while (position < length && /[0-9a-fA-F]/.test(peek())) text += advance();
    const value = Number(text);
    if (text.length <= PREFIX_LENGTH || !Number.isFinite(value) || value > MAXIMUM_HEX_VALUE) {
      diagnostics.addError(
        LEXER_CODES.hexadecimalLiteralRange,
        `Failed parsing '${text}' as a int. It's probably out of range: ${formatHex(0)} - ${formatHex(MAXIMUM_HEX_VALUE)}.`,
        startLine,
        startColumn,
      );
      push("number", text, startLine, startColumn, 0);
    } else push("number", text, startLine, startColumn, value | 0);
  }

  function lexBinaryNumber(): void {
    const startLine = line,
      startColumn = column;
    let text = advance() + advance();
    while (position < length && /[01]/.test(peek())) text += advance();
    const bitCount = text.length - PREFIX_LENGTH;
    if (bitCount > MAXIMUM_BINARY_DIGITS) {
      diagnostics.addError(
        LEXER_CODES.binaryLiteralRange,
        `Failed parsing '${text}' as a int. It's probably out of range.`,
        startLine,
        startColumn,
      );
      push("number", text, startLine, startColumn, 0);
    } else push("number", text, startLine, startColumn, Number(text) | 0);
  }

  function lexDecimalNumber(): void {
    const startLine = line,
      startColumn = column;
    let text = "";
    while (position < length && /[0-9]/.test(peek())) text += advance();
    let isFloat = false;
    if (peek() === "." && /[0-9]/.test(peek(1))) {
      isFloat = true;
      text += advance();
      while (position < length && /[0-9]/.test(peek())) text += advance();
    }
    let value = Number(text);
    if (isFloat) {
      const rounded = Math.round(value);
      diagnostics.addWarning(
        LEXER_CODES.roundedNumber,
        `The value '${text}' will be rounded to ${rounded}.`,
        startLine,
        startColumn,
      );
      value = rounded;
    }
    if (value > SIGNED_DOUBLE_WORD_MAXIMUM) {
      diagnostics.addError(
        isFloat ? LEXER_CODES.fractionalLiteralRange : LEXER_CODES.decimalLiteralRange,
        `Failed parsing '${text}' as a int. It's probably out of range: 0 - ${SIGNED_DOUBLE_WORD_MAXIMUM}.`,
        startLine,
        startColumn,
      );
      value = 0;
    }
    push("number", text, startLine, startColumn, value);
  }

  function lexString(): void {
    const startLine = line,
      startColumn = column;
    advance();
    let content = "";
    let isTerminated = false;
    while (position < length) {
      const character = peek();
      if (character === '"') {
        advance();
        isTerminated = true;
        break;
      }
      if (character === "\n") {
        diagnostics.addError(
          LEXER_CODES.newlineInString,
          `Unterminated string detected. The leading '"' character will be ignored: ${content}`,
          startLine,
          startColumn,
        );
        isTerminated = true;
        break;
      }
      if (character === "\\") {
        advance();
        if (position >= length || peek() === "\n") {
          diagnostics.addError(
            LEXER_CODES.incompleteEscape,
            "Invalid escape sequence: '\\'.",
            line,
            column,
          );
          continue;
        }
        const escape = advance();
        if (escape === "n") content += "\n";
        else if (escape === "t") content += "\t";
        else if (escape === "r") content += "\r";
        else if (escape === "0") content += "\0";
        else if (escape === "\\" || escape === '"' || escape === "'") content += escape;
        else if (escape === "x") {
          const hexDigits = source.slice(position, position + HEX_ESCAPE_LENGTH);
          if (HEX_ESCAPE_PATTERN.test(hexDigits)) {
            advance();
            advance();
            content += String.fromCharCode(parseInt(hexDigits, HEX_RADIX));
          } else
            diagnostics.addError(
              LEXER_CODES.invalidHexadecimalEscape,
              "Invalid escape sequence. Expected '\\x' followed by 2 hex digits (00 to ff or FF). For example '\\x5E' for '^'",
              startLine,
              startColumn,
            );
        } else
          diagnostics.addError(
            LEXER_CODES.unknownEscape,
            `Invalid escape sequence: '\\${escape}'.`,
            startLine,
            startColumn,
          );
        continue;
      }
      content += advance();
    }
    if (!isTerminated)
      diagnostics.addError(
        LEXER_CODES.unterminatedString,
        `Unterminated string detected. The leading '"' character will be ignored: ${content}`,
        startLine,
        startColumn,
      );
    push("string", content, startLine, startColumn, 0, content);
  }
}
