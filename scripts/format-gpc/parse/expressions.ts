import { ASSIGNMENT_OPERATORS, BINARY_LEVELS } from "../../../src/gpc/operators.ts";
import { PREFIX_OPERATORS } from "../operators.ts";
import type { Expression } from "../syntax.ts";
import type { TokenCursor } from "../token-cursor.ts";

export function createExpressionParser({
  readNextToken,
  isPunctuation,
  isPunctuationIn,
  readList,
  expect,
}: TokenCursor) {
  const parseAssignment = (): Expression => {
    const target = parseConditional();
    if (isPunctuationIn(ASSIGNMENT_OPERATORS)) {
      const operator = readNextToken().text;
      return { kind: "assignment", operator, target, value: parseAssignment() };
    }
    return target;
  };

  const parseConditional = (): Expression => {
    const test = parseBinary(0);
    if (!isPunctuation("?")) return test;
    readNextToken();
    const consequent = parseAssignment();
    expect(":");
    return { kind: "conditional", test, consequent, alternate: parseConditional() };
  };

  const parseBinary = (level: number): Expression => {
    const operators = BINARY_LEVELS[level];
    if (!operators) return parseUnary();
    let left = parseBinary(level + 1);
    while (isPunctuationIn(operators)) {
      const operator = readNextToken().text;
      left = { kind: "binary", operator, left, right: parseBinary(level + 1) };
    }
    return left;
  };

  const parseUnary = (): Expression => {
    if (isPunctuationIn(PREFIX_OPERATORS)) {
      const operator = readNextToken().text;
      return { kind: "prefix", operator, operand: parseUnary() };
    }
    let operand = parsePrimary();
    while (isPunctuation("++") || isPunctuation("--")) {
      operand = { kind: "postfix", operator: readNextToken().text, operand };
    }
    return operand;
  };

  const parseArguments = (): Expression[] => {
    expect("(");
    const values = readList(")", parseAssignment);
    readNextToken();
    return values;
  };

  const parsePrimary = (): Expression => {
    const token = readNextToken();
    if (token.kind === "punctuation" && token.text === "(") {
      const inner = parseAssignment();
      expect(")");
      return { kind: "parenthesized", inner };
    }
    if (token.kind === "identifier" && isPunctuation("(")) {
      return { kind: "call", name: token.text, arguments: parseArguments() };
    }
    if (token.kind === "identifier" && isPunctuation("[")) {
      const indexes: Expression[] = [];
      while (isPunctuation("[")) {
        readNextToken();
        indexes.push(parseAssignment());
        expect("]");
      }
      return { kind: "index", name: token.text, indexes };
    }
    if (token.kind === "punctuation" || token.kind === "end") {
      throw new Error(`${token.line}:${token.column} Expected an expression got '${token.text}'.`);
    }
    return { kind: "token", text: token.text };
  };

  return { parseAssignment, parseConditional, parseUnary, parseArguments };
}

export type ExpressionParser = ReturnType<typeof createExpressionParser>;
