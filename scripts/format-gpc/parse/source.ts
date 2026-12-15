import { createExpressionParser } from "./expressions.ts";
import { createStatementParser } from "./statements.ts";
import type { TokenStream } from "../read-tokens.ts";
import type { EnumMember, ListValue, TopLevel, TopLevelBody } from "../syntax.ts";
import { createTokenCursor } from "../token-cursor.ts";

export function parseSource(stream: TokenStream): TopLevel[] {
  const cursor = createTokenCursor(stream);
  const { peekToken, readNextToken, isPunctuation, readList, expect, hasBlankLine, rewindToken } =
    cursor;
  const expressions = createExpressionParser(cursor);
  const { parseAssignment, parseConditional, parseUnary, parseArguments } = expressions;
  const { parseDeclarators, parseBlockBody } = createStatementParser(cursor, expressions);

  const parseListValue = (): ListValue => {
    if (!isPunctuation("{")) return parseAssignment();
    const open = readNextToken();
    const isBrokenInSource = peekToken().line > open.line;
    const items = readList("}", parseListValue);
    readNextToken();
    return { kind: "list", items, isBrokenInSource };
  };

  const parseEnumMember = (): EnumMember => {
    const name = readNextToken().text;
    if (!isPunctuation("=")) return { name, value: null };
    readNextToken();
    return { name, value: parseConditional() };
  };

  const parseDefine = (): TopLevelBody => {
    const name = readNextToken().text;
    expect("=");
    const value = parseAssignment();
    expect(";");
    return { kind: "define", name, value };
  };

  const parseEnum = (): TopLevelBody => {
    expect("{");
    const members = readList("}", parseEnumMember);
    readNextToken();
    expect(";");
    return { kind: "enum", members };
  };

  const parseConstant = (): TopLevelBody => {
    const type = readNextToken().text;
    const name = readNextToken().text;
    let dimensions = 0;
    while (isPunctuation("[")) {
      readNextToken();
      expect("]");
      dimensions++;
    }
    expect("=");
    const value = parseListValue();
    expect(";");
    return { kind: "const", type, name, dimensions, value };
  };

  const parseFunction = (): TopLevelBody => {
    const name = readNextToken().text;
    expect("(");
    const parameters = readList(")", () => readNextToken().text);
    readNextToken();
    return { kind: "function", name, parameters, body: parseBlockBody() };
  };

  const parseTopLevel = (): TopLevelBody => {
    const keyword = readNextToken().text;
    switch (keyword) {
      case "define":
        return parseDefine();
      case "enum":
        return parseEnum();
      case "const":
        return parseConstant();
      case "data": {
        const values = parseArguments();
        expect(";");
        return { kind: "data", values };
      }
      case "remap": {
        const from = parseUnary();
        expect("->");
        const to = parseUnary();
        expect(";");
        return { kind: "remap", from, to };
      }
      case "unmap": {
        const target = parseUnary();
        expect(";");
        return { kind: "unmap", target };
      }
      case "int":
        rewindToken();
        return { kind: "variables", declarators: parseDeclarators() };
      case "init":
      case "main":
        return { kind: "section", keyword, body: parseBlockBody() };
      case "function":
        return parseFunction();
      case "combo":
      case "fcombo":
        return { kind: "combo", keyword, name: readNextToken().text, body: parseBlockBody() };
    }
    throw new Error(`Unexpected '${keyword}' at the top level.`);
  };

  const declarations: TopLevel[] = [];
  while (peekToken().kind !== "end") {
    const hasBlankLineBeforeTopLevel = hasBlankLine();
    declarations.push({ ...parseTopLevel(), hasBlankLineBefore: hasBlankLineBeforeTopLevel });
  }
  return declarations;
}
