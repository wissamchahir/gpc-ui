import { Diagnostics } from "../../src/gpc/diagnostics.ts";
import { lex } from "../../src/gpc/lexer/lex.ts";
import type { Token } from "../../src/gpc/lexer/lex.ts";
import { parse } from "../../src/gpc/parser/parse.ts";

const MAXIMUM_STRAY_TEXT_LENGTH = 40;
const BLANK_LINE_NEWLINE_COUNT = 2;

const findTokenEnd = (source: string, start: number, token: Token): number => {
  if (token.kind !== "string") return start + token.text.length;
  let index = start + 1;
  while (index < source.length && source[index] !== '"' && source[index] !== "\n") {
    index += source[index] === "\\" ? 2 : 1;
  }
  return source[index] === '"' ? index + 1 : index;
};

const buildParseError = (diagnostics: Diagnostics): Error => {
  const first = diagnostics.list.find((diagnostic) => diagnostic.severity === "error");
  return new Error(
    first ? `${first.line}:${first.column} ${first.message}` : "The script does not parse.",
  );
};

export interface TokenStream {
  readonly tokens: readonly Token[];
  readonly hasBlankLineBefore: readonly boolean[];
}

export const readTokens = (source: string): TokenStream => {
  const diagnostics = new Diagnostics();
  const tokens = lex(source, diagnostics);
  if (diagnostics.hasErrors) throw buildParseError(diagnostics);
  const program = parse(tokens, diagnostics);
  if (program === null || diagnostics.hasErrors) throw buildParseError(diagnostics);
  const lineStarts = [0];
  for (let index = 0; index < source.length; index++) {
    if (source[index] === "\n") lineStarts.push(index + 1);
  }
  const hasBlankLineBefore: boolean[] = [];
  const sourceTokens: Token[] = [];
  let previousEnd = 0;
  for (const token of tokens) {
    const lineStart = token.kind === "end" ? source.length : lineStarts[token.line - 1];
    if (lineStart === undefined) throw new Error(`Missing source line ${token.line}`);
    const start = token.kind === "end" ? lineStart : lineStart + token.column - 1;
    const gap = source.slice(previousEnd, start);
    if (!/^[ \t\r\n\uFEFF]*$/.test(gap)) {
      throw new Error(
        `${token.line}:${token.column} The formatter keeps no comments or stray characters: ${JSON.stringify(gap.trim().slice(0, MAXIMUM_STRAY_TEXT_LENGTH))}.`,
      );
    }
    hasBlankLineBefore.push((gap.match(/\n/g)?.length ?? 0) >= BLANK_LINE_NEWLINE_COUNT);
    const end = token.kind === "end" ? start : findTokenEnd(source, start, token);
    sourceTokens.push({ ...token, text: source.slice(start, end) });
    previousEnd = end;
  }
  return { tokens: sourceTokens, hasBlankLineBefore };
};
