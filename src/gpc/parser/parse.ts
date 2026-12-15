import { PARSER_CODES } from "./codes.ts";
import { ASSIGNMENT_OPERATORS, BINARY_LEVELS, UNARY_OPERATORS } from "../operators.ts";
import type { Diagnostics } from "../diagnostics.ts";
import type { Token } from "../lexer/lex.ts";
import type {
  ConstantType,
  ConstantValue,
  EnumMember,
  Position,
  Expression,
  FunctionParameter,
  Statement,
  SwitchCase,
  TopLevel,
  VariableDeclaration,
  VariableItem,
} from "../ast.ts";

class ParseError extends Error {}

type IncrementOperator = "++" | "--";

const END_OF_FILE_TOKEN: Token = {
  kind: "end",
  text: "",
  value: 0,
  stringValue: "",
  line: 1,
  column: 1,
};

function isConstantType(text: string): text is ConstantType {
  return CONSTANT_TYPES.has(text);
}

function findSemicolonErrorCode(token: Token): string {
  if (token.text === ")") return PARSER_CODES.expectedSemicolonBeforeParenthesis;
  if (token.text === "]") return PARSER_CODES.expectedSemicolonBeforeBracket;
  return PARSER_CODES.invalidSyntax;
}

function readIncrementOperator(token: Token): IncrementOperator | null {
  if (token.kind !== "punctuation") return null;
  if (token.text === "++" || token.text === "--") return token.text;
  return null;
}

const CONSTANT_TYPES = new Set([
  "int8",
  "uint8",
  "int16",
  "uint16",
  "int32",
  "string",
  "image",
  "ps5adt",
]);
const DEPRECATED_TYPES: Readonly<Record<string, ConstantType>> = {
  int: "int16",
  char: "int8",
  byte: "uint8",
};
export function parse(tokens: readonly Token[], diagnostics: Diagnostics): TopLevel[] | null {
  let position = 0;
  const peek = (offset = 0): Token =>
    tokens[Math.min(position + offset, tokens.length - 1)] ?? END_OF_FILE_TOKEN;
  const consumeToken = (): Token =>
    tokens[Math.min(position++, tokens.length - 1)] ?? END_OF_FILE_TOKEN;
  const isPunctuation = (text: string, offset = 0): boolean =>
    peek(offset).kind === "punctuation" && peek(offset).text === text;
  const isIdentifier = (text: string, offset = 0): boolean =>
    peek(offset).kind === "identifier" && peek(offset).text === text;
  const describe = (token: Token): string => (token.kind === "end" ? "end of file" : token.text);

  function fail(code: string, message: string, token: Token = peek()): never {
    diagnostics.addError(code, message, token.line, token.column);
    throw new ParseError(message);
  }

  function expectPunctuation(text: string, code: string, description = `'${text}'`): Token {
    if (isPunctuation(text)) return consumeToken();
    fail(code, `Expected ${description} got '${describe(peek())}'.`);
  }

  function expectClosingParenthesis(): void {
    if (!isPunctuation(")"))
      fail(
        PARSER_CODES.expectedClosingParenthesis,
        `Expected ')' after expression got '${describe(peek())}'.`,
      );
    consumeToken();
  }

  function expectSemicolon(): void {
    if (isPunctuation(";")) {
      consumeToken();
      return;
    }
    const token = peek();
    fail(findSemicolonErrorCode(token), `Expected ';' after expression got '${describe(token)}'.`);
  }

  function returnToDeclarationSemicolon(): void {
    position--;
  }

  function expectName(code: string, description: string): Token {
    if (peek().kind === "identifier") return consumeToken();
    fail(code, `Expected ${description}.`);
  }

  function parseAssignment(): Expression {
    const left = parseCondition();
    const token = peek();
    if (token.kind === "punctuation" && ASSIGNMENT_OPERATORS.has(token.text)) {
      consumeToken();
      const value = parseAssignment();
      return {
        kind: "assign",
        operator: token.text,
        target: left,
        value,
        line: left.line,
        column: left.column,
      };
    }
    return left;
  }

  function parseCondition(): Expression {
    const condition = parseBinary(0);
    if (!isPunctuation("?")) return condition;
    consumeToken();
    const whenTrue = parseAssignment();
    if (!isPunctuation(":"))
      fail(
        PARSER_CODES.expectedConditionalColon,
        `Expected ':' after conditional expression got '${describe(peek())}'.`,
      );
    consumeToken();
    const whenFalse = parseCondition();
    return {
      kind: "conditional",
      condition,
      whenTrue,
      whenFalse,
      line: condition.line,
      column: condition.column,
    };
  }

  function parseBinary(level: number): Expression {
    const operators = BINARY_LEVELS[level];
    if (!operators) return parseUnary();
    let left = parseBinary(level + 1);
    for (;;) {
      const token = peek();
      if (token.kind === "punctuation" && operators.includes(token.text)) {
        consumeToken();
        const right = parseBinary(level + 1);
        left = {
          kind: "binary",
          operator: token.text,
          left,
          right,
          line: left.line,
          column: left.column,
        };
      } else return left;
    }
  }

  function parseUnary(): Expression {
    const token = peek();
    if (token.kind === "punctuation" && UNARY_OPERATORS.includes(token.text)) {
      consumeToken();
      const operand = parseUnary();
      return {
        kind: "unary",
        operator: token.text,
        expression: operand,
        line: token.line,
        column: token.column,
      };
    }
    const prefixOperator = readIncrementOperator(token);
    if (prefixOperator) {
      consumeToken();
      const target = parseUnary();
      return {
        kind: "update",
        operator: prefixOperator,
        isPrefix: true,
        target,
        line: token.line,
        column: token.column,
      };
    }
    return parsePostfix();
  }

  function parsePostfix(): Expression {
    let expression = parsePrimary();
    for (
      let operator = readIncrementOperator(peek());
      operator;
      operator = readIncrementOperator(peek())
    ) {
      consumeToken();
      expression = {
        kind: "update",
        operator,
        isPrefix: false,
        target: expression,
        line: expression.line,
        column: expression.column,
      };
    }
    return expression;
  }

  function parseArguments(): Expression[] {
    const argumentList: Expression[] = [];
    if (isPunctuation(")")) {
      consumeToken();
      return argumentList;
    }
    for (;;) {
      argumentList.push(parseAssignment());
      if (isPunctuation(",")) {
        consumeToken();
        continue;
      }
      if (isPunctuation(")")) {
        consumeToken();
        return argumentList;
      }
      fail(
        PARSER_CODES.expectedClosingParenthesis,
        `Expected ')' after expression got '${describe(peek())}'.`,
      );
    }
  }

  function parsePrimary(): Expression {
    const token = peek();
    if (token.kind === "number") {
      consumeToken();
      return { kind: "number", value: token.value, line: token.line, column: token.column };
    }
    if (token.kind === "string") {
      consumeToken();
      return { kind: "string", value: token.stringValue, line: token.line, column: token.column };
    }
    if (token.kind === "punctuation" && token.text === "(") {
      consumeToken();
      const expression = parseAssignment();
      expectClosingParenthesis();
      return { ...expression, isParenthesized: true };
    }
    if (token.kind === "identifier") {
      consumeToken();
      switch (token.text) {
        case "sizeof": {
          expectPunctuation("(", PARSER_CODES.expectedOpeningParenthesis);
          const isTypeOperand =
            peek().kind === "identifier" && isConstantType(peek().text) && isPunctuation(")", 1);
          const operand = isTypeOperand ? consumeToken().text : parseAssignment();
          expectClosingParenthesis();
          return { kind: "sizeof", operand, line: token.line, column: token.column };
        }
        case "addr": {
          expectPunctuation("(", PARSER_CODES.expectedOpeningParenthesis);
          const operand = parseAssignment();
          expectClosingParenthesis();
          return { kind: "address", operand, line: token.line, column: token.column };
        }
      }
      if (isPunctuation("(")) {
        consumeToken();
        return {
          kind: "call",
          name: token.text,
          argumentList: parseArguments(),
          line: token.line,
          column: token.column,
        };
      }
      if (isPunctuation("[")) {
        const indexes: Expression[] = [];
        while (isPunctuation("[")) {
          consumeToken();
          indexes.push(parseAssignment());
          if (!isPunctuation("]"))
            fail(
              PARSER_CODES.expectedClosingBracket,
              `Expected ']' after expression got '${describe(peek())}'.`,
            );
          consumeToken();
        }
        return {
          kind: "index",
          name: token.text,
          index: indexes,
          line: token.line,
          column: token.column,
        };
      }
      return { kind: "identifier", name: token.text, line: token.line, column: token.column };
    }
    fail(PARSER_CODES.expectedExpression, `Expected expression got '${describe(token)}'.`);
  }

  function parseBlockBody(): Statement[] {
    const body: Statement[] = [];
    while (!isPunctuation("}")) {
      if (peek().kind === "end") fail(PARSER_CODES.expectedBlockEnd, "Expected '}' after block.");
      body.push(parseStatement());
    }
    consumeToken();
    return body;
  }

  function parseBraced(code: string = PARSER_CODES.expectedOpeningBrace): Statement[] {
    expectPunctuation("{", code);
    return parseBlockBody();
  }

  function parseVariableDeclaration(): VariableDeclaration {
    const start = consumeToken();
    const items: VariableItem[] = [];
    for (;;) {
      if (peek().kind !== "identifier")
        fail(
          PARSER_CODES.expectedVariableName,
          `Expected variable name after 'int' got '${describe(peek())}'.`,
        );
      const name = consumeToken();
      let size: Expression | null = null;
      let isArray = false;
      if (isPunctuation("[")) {
        consumeToken();
        isArray = true;
        if (isPunctuation("]"))
          fail(PARSER_CODES.nonconstantArraySize, "Array size must be a constant");
        size = parseAssignment();
        if (!isPunctuation("]"))
          fail(PARSER_CODES.expectedClosingBracket, "Expected ']' after array size.");
        consumeToken();
      }
      let initializer: Expression | null = null;
      if (isPunctuation("=")) {
        consumeToken();
        if (isArray) fail(PARSER_CODES.invalidSyntax, "Runtime arrays cannot have an initializer.");
        initializer = parseAssignment();
      }
      items.push({
        name: name.text,
        size,
        initializer,
        isArray,
        line: name.line,
        column: name.column,
      });
      if (isPunctuation(",")) {
        consumeToken();
        continue;
      }
      break;
    }
    expectSemicolon();
    return { items, line: start.line, column: start.column };
  }

  function parseStatement(): Statement {
    const token = peek();
    const location = { line: token.line, column: token.column };
    if (token.kind === "punctuation") {
      if (token.text === "{") {
        consumeToken();
        return { kind: "block", body: parseBlockBody(), ...location };
      }
      if (token.text === ";") {
        consumeToken();
        return { kind: "empty", ...location };
      }
    }
    if (token.kind === "identifier") {
      switch (token.text) {
        case "int": {
          const declaration = parseVariableDeclaration();
          diagnostics.addError(
            PARSER_CODES.misplacedVariable,
            "Variables should be declared at top level",
            declaration.line,
            declaration.column,
          );
          return { kind: "declaration", declaration, ...location };
        }
        case "if":
          return parseIf();
        case "while": {
          consumeToken();
          expectPunctuation("(", PARSER_CODES.invalidSyntax);
          const condition = parseAssignment();
          expectPunctuation(")", PARSER_CODES.expectedClosingParenthesis);
          return { kind: "while", condition, body: parseBody(), ...location };
        }
        case "do": {
          consumeToken();
          const body = parseBody();
          if (!isIdentifier("while"))
            fail(PARSER_CODES.expectedWhileAfterDo, "Expected 'while' after do block.");
          consumeToken();
          expectPunctuation("(", PARSER_CODES.invalidSyntax);
          const condition = parseAssignment();
          expectPunctuation(")", PARSER_CODES.expectedClosingParenthesis);
          if (!isPunctuation(";"))
            fail(
              PARSER_CODES.expectedDoWhileSemicolon,
              `Expected ';' after do-while statement got '${describe(peek())}'.`,
            );
          consumeToken();
          return { kind: "do", condition, body, ...location };
        }
        case "for":
          return parseFor();
        case "switch":
          return parseSwitch();
        case "break":
          consumeToken();
          expectSemicolon();
          return { kind: "break", ...location };
        case "continue":
          consumeToken();
          expectSemicolon();
          return { kind: "continue", ...location };
        case "return": {
          consumeToken();
          let value: Expression | null = null;
          if (!isPunctuation(";")) value = parseAssignment();
          expectSemicolon();
          return { kind: "return", value, ...location };
        }
        case "else":
          fail(PARSER_CODES.expectedStatementOrDeclaration, "Expected statement got 'else'.");
      }
    }
    const expression = parseAssignment();
    expectSemicolon();
    return { kind: "expression", expression, ...location };
  }

  function parseBody(): Statement {
    if (isPunctuation("{")) {
      const token = consumeToken();
      return { kind: "block", body: parseBlockBody(), line: token.line, column: token.column };
    }
    if (isPunctuation(";")) fail(PARSER_CODES.unexpectedSemicolon, "Unexpected ';'.");
    return parseStatement();
  }

  function parseIf(): Statement {
    const token = consumeToken();
    if (!isPunctuation("("))
      fail(
        PARSER_CODES.expectedIfConditionStart,
        `Expected '(' after 'if' got '${describe(peek())}'.`,
      );
    consumeToken();
    const condition = parseAssignment();
    if (!isPunctuation(")"))
      fail(
        PARSER_CODES.expectedIfConditionEnd,
        `Expected ')' after if condition got '${describe(peek())}'.`,
      );
    consumeToken();
    const then = parseBody();
    let otherwise: Statement | null = null;
    if (isIdentifier("else")) {
      consumeToken();
      otherwise = isIdentifier("if") ? parseIf() : parseBody();
    }
    return { kind: "if", condition, then, otherwise, line: token.line, column: token.column };
  }

  function parseExpressionList(end: string): Expression[] {
    const list: Expression[] = [];
    if (isPunctuation(end)) return list;
    for (;;) {
      list.push(parseAssignment());
      if (isPunctuation(",")) {
        consumeToken();
        continue;
      }
      return list;
    }
  }

  function parseFor(): Statement {
    const token = consumeToken();
    if (!isPunctuation("("))
      fail(
        PARSER_CODES.expectedForHeaderStart,
        `Expected '(' after 'for' got '${describe(peek())}'.`,
      );
    consumeToken();
    let initializers: Expression[] = [];
    if (isIdentifier("int")) {
      const declaration = parseVariableDeclaration();
      diagnostics.addError(
        PARSER_CODES.misplacedForVariable,
        "Variables should be declared at top level",
        declaration.line,
        declaration.column,
      );
      returnToDeclarationSemicolon();
    } else initializers = parseExpressionList(";");
    if (!isPunctuation(";"))
      fail(
        PARSER_CODES.expectedForInitializerSemicolon,
        "Expected ';' after for loop initializer.",
      );
    consumeToken();
    const condition = isPunctuation(";") ? null : parseAssignment();
    if (!isPunctuation(";"))
      fail(PARSER_CODES.expectedForConditionSemicolon, "Expected ';' after for loop condition.");
    consumeToken();
    const step = parseExpressionList(")");
    expectPunctuation(")", PARSER_CODES.expectedClosingParenthesis);
    const body = parseBody();
    return {
      kind: "for",
      initializers,
      condition,
      step,
      body,
      line: token.line,
      column: token.column,
    };
  }

  function parseSwitch(): Statement {
    const token = consumeToken();
    expectPunctuation("(", PARSER_CODES.invalidSyntax);
    const expression = parseAssignment();
    expectPunctuation(")", PARSER_CODES.expectedClosingParenthesis);
    expectPunctuation("{", PARSER_CODES.expectedOpeningBrace);
    const cases: SwitchCase[] = [];
    while (!isPunctuation("}")) {
      const caseToken = peek();
      if (isIdentifier("case")) {
        consumeToken();
        const value = parseCondition();
        expectPunctuation(":", PARSER_CODES.invalidSyntax);
        if (!isPunctuation("{"))
          fail(
            PARSER_CODES.expectedOpeningBrace,
            "Expected '{' before case body: case bodies need braces.",
          );
        cases.push({
          value,
          body: parseBraced(),
          line: caseToken.line,
          column: caseToken.column,
        });
      } else if (isIdentifier("default")) {
        consumeToken();
        expectPunctuation(":", PARSER_CODES.invalidSyntax);
        if (!isPunctuation("{"))
          fail(
            PARSER_CODES.expectedOpeningBrace,
            "Expected '{' before default body: case bodies need braces.",
          );
        cases.push({
          value: null,
          body: parseBraced(),
          line: caseToken.line,
          column: caseToken.column,
        });
      } else
        fail(
          PARSER_CODES.expectedSwitchEnd,
          `Expected '}' after switch body got '${describe(caseToken)}'.`,
        );
    }
    consumeToken();
    return { kind: "switch", expression, cases, line: token.line, column: token.column };
  }

  function parseConstantValue(): ConstantValue {
    if (!isPunctuation("{")) return parseAssignment();
    consumeToken();
    const items: ConstantValue[] = [];
    if (isPunctuation("}")) {
      consumeToken();
      return items;
    }
    for (;;) {
      items.push(parseConstantValue());
      if (isPunctuation(",")) {
        consumeToken();
        if (isPunctuation("}"))
          fail(PARSER_CODES.trailingComma, "Trailing comma in array initializer.");
        continue;
      }
      if (isPunctuation("}")) {
        consumeToken();
        return items;
      }
      fail(PARSER_CODES.expectedComma, `Expected ',' between values got '${describe(peek())}'.`);
    }
  }

  function parseDefine(): TopLevel {
    consumeToken();
    const name = expectName(PARSER_CODES.expectedName, "definition name");
    if (!isPunctuation("="))
      fail(PARSER_CODES.expectedEquals, "Expected '=' after definition name.");
    consumeToken();
    const value = parseAssignment();
    expectSemicolon();
    return { kind: "define", name: name.text, value, line: name.line, column: name.column };
  }

  function parseEnum(location: Position): TopLevel {
    consumeToken();
    expectPunctuation("{", PARSER_CODES.expectedOpeningBrace);
    const members: EnumMember[] = [];
    while (!isPunctuation("}")) {
      const member = expectName(PARSER_CODES.expectedName, "enum member name");
      let value: Expression | null = null;
      if (isPunctuation("=")) {
        consumeToken();
        value = parseCondition();
      }
      members.push({ name: member.text, value, line: member.line, column: member.column });
      if (isPunctuation(",")) {
        consumeToken();
        if (isPunctuation("}")) fail(PARSER_CODES.trailingComma, "Trailing comma in enum.");
      } else if (!isPunctuation("}"))
        fail(
          PARSER_CODES.expectedComma,
          `Expected ',' after enum member got '${describe(peek())}'.`,
        );
    }
    consumeToken();
    expectSemicolon();
    return { kind: "enum", members, ...location };
  }

  function parseConstant(): TopLevel {
    consumeToken();
    const typeToken = peek();
    let type: ConstantType;
    let deprecatedType: string | null = null;
    const deprecatedConstantType =
      typeToken.kind === "identifier" ? DEPRECATED_TYPES[typeToken.text] : undefined;
    if (typeToken.kind === "identifier" && isConstantType(typeToken.text)) type = typeToken.text;
    else if (deprecatedConstantType) {
      type = deprecatedConstantType;
      deprecatedType = typeToken.text;
    } else
      fail(
        PARSER_CODES.expectedConstantType,
        `Expected const array data type got '${describe(typeToken)}'.`,
      );
    consumeToken();
    const name = expectName(PARSER_CODES.expectedName, "const array name");
    let dimensions = 0;
    let isSizeGiven = false;
    while (isPunctuation("[")) {
      consumeToken();
      if (!isPunctuation("]")) {
        isSizeGiven = true;
        parseAssignment();
      }
      if (!isPunctuation("]")) fail(PARSER_CODES.expectedClosingBracket, "Expected ']' after '['.");
      consumeToken();
      dimensions++;
    }
    if (!isPunctuation("="))
      fail(PARSER_CODES.expectedEquals, "Expected '=' before const array body.");
    consumeToken();
    const value = parseConstantValue();
    expectSemicolon();
    if (isSizeGiven)
      diagnostics.addError(
        PARSER_CODES.specifiedConstantArraySize,
        "Const arrays cannot have a size specified in brackets. Use empty brackets [] instead.",
        name.line,
        name.column,
      );
    return {
      kind: "const",
      type,
      deprecatedType,
      name: name.text,
      dimensions,
      value,
      isSizeGiven,
      line: name.line,
      column: name.column,
    };
  }

  function parseFunction(): TopLevel {
    consumeToken();
    const name = expectName(PARSER_CODES.expectedName, "function name");
    expectPunctuation("(", PARSER_CODES.invalidSyntax);
    const parameters: FunctionParameter[] = [];
    if (!isPunctuation(")")) {
      for (;;) {
        if (peek().kind !== "identifier")
          fail(
            PARSER_CODES.expectedParameterName,
            `Expected parameter name got '${describe(peek())}'.`,
          );
        const parameter = consumeToken();
        parameters.push({
          name: parameter.text,
          line: parameter.line,
          column: parameter.column,
        });
        if (isPunctuation(",")) {
          consumeToken();
          continue;
        }
        break;
      }
    }
    if (!isPunctuation(")"))
      fail(
        PARSER_CODES.expectedParameterListEnd,
        `Expected ')' after function parameters got '${describe(peek())}'.`,
      );
    consumeToken();
    const body = parseBraced();
    return {
      kind: "function",
      name: name.text,
      parameters,
      body,
      line: name.line,
      column: name.column,
    };
  }

  function parseCombo(token: Token): TopLevel {
    consumeToken();
    const name = expectName(PARSER_CODES.expectedName, `${token.text} name`);
    const body = parseBraced();
    return {
      kind: "combo",
      name: name.text,
      isFast: token.text === "fcombo",
      body,
      line: name.line,
      column: name.column,
    };
  }

  function parseTopLevel(): TopLevel {
    const token = peek();
    const location = { line: token.line, column: token.column };
    if (token.kind !== "identifier") {
      if (token.text === ";")
        fail(PARSER_CODES.unexpectedSemicolon, "Unexpected ';' at top level.");
      fail(
        PARSER_CODES.expectedStatementOrDeclaration,
        `Expected a top-level declaration. Got '${describe(token)}'.`,
      );
    }
    switch (token.text) {
      case "define":
        return parseDefine();
      case "enum":
        return parseEnum(location);
      case "const":
        return parseConstant();
      case "data": {
        consumeToken();
        if (isPunctuation("{"))
          fail(
            PARSER_CODES.invalidDataSyntax,
            "Invalid data syntax. Use 'data(value1, value2, ...);' instead of braces.",
          );
        expectPunctuation("(", PARSER_CODES.expectedOpeningParenthesis);
        const values = parseArguments();
        expectSemicolon();
        if (values.length === 0)
          fail(PARSER_CODES.emptyData, "data() must contain at least one value.", token);
        return { kind: "data", values, ...location };
      }
      case "remap": {
        consumeToken();
        const from = parseUnary();
        expectPunctuation("->", PARSER_CODES.invalidSyntax);
        const destination = parseUnary();
        expectSemicolon();
        return { kind: "remap", from, to: destination, ...location };
      }
      case "unmap": {
        consumeToken();
        const target = parseUnary();
        expectSemicolon();
        return { kind: "unmap", target, ...location };
      }
      case "int":
        return { kind: "variable", declaration: parseVariableDeclaration(), ...location };
      case "init": {
        consumeToken();
        return { kind: "init", body: parseBraced(), ...location };
      }
      case "main": {
        consumeToken();
        return { kind: "main", body: parseBraced(), ...location };
      }
      case "function":
        return parseFunction();
      case "combo":
      case "fcombo":
        return parseCombo(token);
    }
    fail(
      PARSER_CODES.expectedStatementOrDeclaration,
      `Expected a top-level declaration. Got '${token.text}'.`,
    );
  }

  const topLevels: TopLevel[] = [];
  try {
    while (peek().kind !== "end") topLevels.push(parseTopLevel());
  } catch (error) {
    if (error instanceof ParseError) return null;
    throw error;
  }
  return topLevels;
}
