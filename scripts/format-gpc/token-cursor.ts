import type { TokenStream } from "./read-tokens.ts";

export function createTokenCursor({ tokens, hasBlankLineBefore }: TokenStream) {
  let position = 0;
  const readToken = (index: number) => {
    const token = tokens[Math.min(index, tokens.length - 1)];
    if (!token) throw new Error("Missing end of input token.");
    return token;
  };
  const peekToken = (offset = 0) => readToken(position + offset);
  const readNextToken = () => readToken(position++);
  const isPunctuation = (text: string, offset = 0) => {
    const token = peekToken(offset);
    return token.kind === "punctuation" && token.text === text;
  };
  const isPunctuationIn = (texts: ReadonlySet<string> | readonly string[]) => {
    const token = peekToken();
    if (token.kind !== "punctuation") return false;
    return "has" in texts ? texts.has(token.text) : texts.includes(token.text);
  };
  const readList = <Item>(end: string, readItem: () => Item): Item[] => {
    const items: Item[] = [];
    while (!isPunctuation(end)) {
      items.push(readItem());
      if (isPunctuation(",")) readNextToken();
    }
    return items;
  };
  const isWord = (text: string) => {
    const token = peekToken();
    return token.kind === "identifier" && token.text === text;
  };
  const expect = (text: string) => {
    const token = readNextToken();
    if (token.text !== text) {
      throw new Error(`${token.line}:${token.column} Expected '${text}' got '${token.text}'.`);
    }
    return token;
  };
  const hasBlankLine = () => hasBlankLineBefore[position] ?? false;
  const rewindToken = () => {
    position--;
  };
  return {
    peekToken,
    readNextToken,
    isPunctuation,
    isPunctuationIn,
    readList,
    isWord,
    expect,
    hasBlankLine,
    rewindToken,
  };
}

export type TokenCursor = ReturnType<typeof createTokenCursor>;
