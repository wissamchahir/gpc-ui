type TokenKind =
  | "plain"
  | "comment"
  | "string"
  | "number"
  | "keyword"
  | "type"
  | "function"
  | "constant"
  | "name"
  | "punctuation";

export type Token = { readonly kind: TokenKind; readonly text: string };

const CONTROL_WORDS: ReadonlySet<string> = new Set([
  "if",
  "else",
  "while",
  "for",
  "do",
  "break",
  "continue",
  "return",
  "define",
  "enum",
  "init",
  "main",
  "combo",
  "function",
]);

const TYPE_WORDS: ReadonlySet<string> = new Set([
  "int",
  "int8",
  "int16",
  "int32",
  "uint8",
  "uint16",
  "uint32",
  "fix32",
  "string",
  "image",
  "data",
  "const",
]);

const TOKEN_PATTERN =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(\b\d+\b)|([A-Za-z_][A-Za-z0-9_]*)(?=\s*\()|([A-Za-z_][A-Za-z0-9_]*)|([{}()[\];,.=+\-*/%<>!&|^?:~]+)/g;

const CONSTANT_PATTERN = /^[A-Z][A-Z0-9_]+$/;

function classifyReserved(word: string): TokenKind | null {
  if (CONTROL_WORDS.has(word)) return "keyword";
  return TYPE_WORDS.has(word) ? "type" : null;
}

const classifyCall = (word: string): TokenKind => classifyReserved(word) ?? "function";

const classifyName = (word: string): TokenKind =>
  classifyReserved(word) ?? (CONSTANT_PATTERN.test(word) ? "constant" : "name");

function classify(match: RegExpMatchArray): TokenKind {
  const [, comment, text, number, call, word] = match;
  if (comment !== undefined) return "comment";
  if (text !== undefined) return "string";
  if (number !== undefined) return "number";
  if (call !== undefined) return classifyCall(call);
  if (word !== undefined) return classifyName(word);
  return "punctuation";
}

export function tokenize(line: string): readonly Token[] {
  const tokens: Token[] = [];
  let position = 0;
  for (const match of line.matchAll(TOKEN_PATTERN)) {
    const start = match.index;
    if (start > position) tokens.push({ kind: "plain", text: line.slice(position, start) });
    tokens.push({ kind: classify(match), text: match[0] });
    position = start + match[0].length;
  }
  if (position < line.length) tokens.push({ kind: "plain", text: line.slice(position) });
  return tokens;
}
