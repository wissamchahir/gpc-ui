import type { ExpressionParser } from "./expressions.ts";
import type { Case, Declarator, Expression, Statement, StatementBody } from "../syntax.ts";
import type { TokenCursor } from "../token-cursor.ts";

export function createStatementParser(
  { peekToken, readNextToken, isPunctuation, readList, isWord, expect, hasBlankLine }: TokenCursor,
  { parseAssignment, parseConditional }: ExpressionParser,
) {
  const parseDeclarators = (): Declarator[] => {
    readNextToken();
    const declarators: Declarator[] = [];
    for (;;) {
      const name = readNextToken().text;
      let size: Expression | null = null;
      let value: Expression | null = null;
      if (isPunctuation("[")) {
        readNextToken();
        size = parseAssignment();
        expect("]");
      }
      if (isPunctuation("=")) {
        readNextToken();
        value = parseAssignment();
      }
      declarators.push({ name, size, value });
      if (!isPunctuation(",")) break;
      readNextToken();
    }
    expect(";");
    return declarators;
  };

  const parseBlockBody = (): Statement[] => {
    expect("{");
    const body: Statement[] = [];
    while (!isPunctuation("}")) body.push(parseStatement());
    readNextToken();
    return body;
  };

  const parseCondition = (): Expression => {
    expect("(");
    const test = parseAssignment();
    expect(")");
    return test;
  };

  const parseStatement = (): Statement => {
    const hasBlankLineBefore = hasBlankLine();
    return { ...parseStatementBody(), hasBlankLineBefore };
  };

  const parseIf = (): StatementBody => {
    readNextToken();
    const test = parseCondition();
    const consequent = parseStatement();
    let alternate: Statement | null = null;
    if (isWord("else")) {
      readNextToken();
      alternate = parseStatement();
    }
    return { kind: "if", test, consequent, alternate };
  };

  const parseWhile = (): StatementBody => {
    readNextToken();
    const test = parseCondition();
    return { kind: "while", test, body: parseStatement() };
  };

  const parseDoWhile = (): StatementBody => {
    readNextToken();
    const body = parseStatement();
    expect("while");
    const test = parseCondition();
    expect(";");
    return { kind: "do", test, body };
  };

  const parseFor = (): StatementBody => {
    readNextToken();
    expect("(");
    const initial = readList(";", parseAssignment);
    readNextToken();
    const test = isPunctuation(";") ? null : parseAssignment();
    expect(";");
    const update = readList(")", parseAssignment);
    readNextToken();
    return { kind: "for", initial, test, update, body: parseStatement() };
  };

  const parseSwitch = (): StatementBody => {
    readNextToken();
    const discriminant = parseCondition();
    expect("{");
    const cases: Case[] = [];
    while (!isPunctuation("}")) {
      const hasBlankLineBeforeCase = hasBlankLine();
      const keyword = readNextToken().text;
      const test = keyword === "case" ? parseConditional() : null;
      expect(":");
      cases.push({
        test,
        body: parseBlockBody(),
        hasBlankLineBefore: hasBlankLineBeforeCase,
      });
    }
    readNextToken();
    return { kind: "switch", discriminant, cases };
  };

  const parseStatementBody = (): StatementBody => {
    const token = peekToken();
    if (isPunctuation("{")) return { kind: "block", body: parseBlockBody() };
    if (isPunctuation(";")) {
      readNextToken();
      return { kind: "empty" };
    }
    if (token.kind === "identifier") {
      switch (token.text) {
        case "int":
          return { kind: "declaration", declarators: parseDeclarators() };
        case "if":
          return parseIf();
        case "while":
          return parseWhile();
        case "do":
          return parseDoWhile();
        case "for":
          return parseFor();
        case "switch":
          return parseSwitch();
        case "break":
        case "continue":
          readNextToken();
          expect(";");
          return { kind: "jump", keyword: token.text };
        case "return": {
          readNextToken();
          const value = isPunctuation(";") ? null : parseAssignment();
          expect(";");
          return { kind: "return", value };
        }
      }
    }
    const expression = parseAssignment();
    expect(";");
    return { kind: "expression", expression };
  };

  return { parseDeclarators, parseBlockBody };
}
