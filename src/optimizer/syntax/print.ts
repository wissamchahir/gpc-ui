import { listStatements } from "../../gpc/traverse.ts";
import type { ConstantValue, Expression, Statement, TopLevel } from "../../gpc/ast.ts";

const PRECEDENCE_BY_OPERATOR: ReadonlyMap<string, number> = new Map([
  ["||", 1],
  ["^^", 2],
  ["&&", 3],
  ["|", 4],
  ["^", 5],
  ["&", 6],
  ["==", 7],
  ["!=", 7],
  ["<", 8],
  ["<=", 8],
  [">", 8],
  [">=", 8],
  ["<<", 9],
  [">>", 9],
  ["+", 10],
  ["-", 10],
  ["*", 11],
  ["/", 11],
  ["%", 11],
]);
const UNARY_PRECEDENCE = 12;
const PRIMARY_PRECEDENCE = 13;
const LOWEST_PRECEDENCE = 0;
const CONDITION_PRECEDENCE = 1;
const INDENT = "    ";
const MINIMUM_PRINTABLE_CODE = 32;
const MAXIMUM_PRINTABLE_CODE = 126;
const BYTE_MASK = 255;
const HEXADECIMAL_RADIX = 16;
const HEXADECIMAL_WIDTH = 2;

const getOperatorPrecedence = (operator: string): number =>
  PRECEDENCE_BY_OPERATOR.get(operator) ?? Number.NaN;

const getPrecedence = (expression: Expression): number => {
  if (expression.kind === "binary") return getOperatorPrecedence(expression.operator);
  if (expression.kind === "conditional" || expression.kind === "assign") return LOWEST_PRECEDENCE;
  if (expression.kind === "unary" || (expression.kind === "number" && expression.value < 0))
    return UNARY_PRECEDENCE;
  if (expression.kind === "update" && expression.isPrefix) return UNARY_PRECEDENCE;
  return PRIMARY_PRECEDENCE;
};

function printExpression(expression: Expression, minimum = LOWEST_PRECEDENCE): string {
  const text = printWithoutParentheses(expression);
  return getPrecedence(expression) < minimum ? `(${text})` : text;
}

function printWithoutParentheses(expression: Expression): string {
  switch (expression.kind) {
    case "number":
      return String(expression.value);
    case "string":
      return quote(expression.value);
    case "identifier":
      return expression.name;
    case "index":
      return (
        expression.name + expression.index.map((index) => `[${printExpression(index)}]`).join("")
      );
    case "call":
      return `${expression.name}(${expression.argumentList.map((argument) => printExpression(argument)).join(", ")})`;
    case "unary": {
      const operand = expression.expression;
      const isParenthesized =
        operand.kind === "unary" ||
        (operand.kind === "number" && operand.value < 0) ||
        (operand.kind === "update" && operand.isPrefix);
      return (
        expression.operator +
        (isParenthesized
          ? `(${printWithoutParentheses(operand)})`
          : printExpression(operand, UNARY_PRECEDENCE))
      );
    }
    case "update":
      return expression.isPrefix
        ? expression.operator + printExpression(expression.target, UNARY_PRECEDENCE)
        : printExpression(expression.target, PRIMARY_PRECEDENCE) + expression.operator;
    case "binary": {
      const precedence = getOperatorPrecedence(expression.operator);
      return `${printExpression(expression.left, precedence)} ${expression.operator} ${printExpression(expression.right, precedence + 1)}`;
    }
    case "conditional":
      return `${printExpression(expression.condition, CONDITION_PRECEDENCE)} ? ${printExpression(expression.whenTrue)} : ${printExpression(expression.whenFalse)}`;
    case "assign":
      return `${printExpression(expression.target, PRIMARY_PRECEDENCE)} ${expression.operator} ${printExpression(expression.value)}`;
    case "sizeof":
      return `sizeof(${typeof expression.operand === "string" ? expression.operand : printExpression(expression.operand)})`;
    case "address":
      return `addr(${printExpression(expression.operand)})`;
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

function quote(text: string): string {
  let output = '"';
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (character === "\\" || character === '"') output += "\\" + character;
    else if (code < MINIMUM_PRINTABLE_CODE || code > MAXIMUM_PRINTABLE_CODE)
      output +=
        "\\x" +
        (code & BYTE_MASK)
          .toString(HEXADECIMAL_RADIX)
          .toUpperCase()
          .padStart(HEXADECIMAL_WIDTH, "0");
    else output += character;
  }
  return output + '"';
}

const createIndentation = (depth: number) => INDENT.repeat(depth);

function printStatement(statement: Statement, depth: number): string[] {
  const indent = createIndentation(depth);
  const printNested = (nested: Statement) => printStatement(nested, depth + 1);
  switch (statement.kind) {
    case "block":
      return statement.body.flatMap((child) => printStatement(child, depth));
    case "empty":
      return [];
    case "expression":
      return [`${indent}${printExpression(statement.expression)};`];
    case "break":
      return [`${indent}break;`];
    case "continue":
      return [`${indent}continue;`];
    case "return":
      return [`${indent}return${statement.value ? " " + printExpression(statement.value) : ""};`];
    case "declaration":
      return [];
    case "if": {
      const output = [
        `${indent}if (${printExpression(statement.condition)}) {`,
        ...listStatements(statement.then).flatMap(printNested),
      ];
      let alternative = statement.otherwise;
      while (alternative) {
        const inner = listStatements(alternative);
        const [only] = inner;
        if (inner.length === 1 && only?.kind === "if") {
          output.push(
            `${indent}} else if (${printExpression(only.condition)}) {`,
            ...listStatements(only.then).flatMap(printNested),
          );
          alternative = only.otherwise;
        } else {
          output.push(`${indent}} else {`, ...inner.flatMap(printNested));
          alternative = null;
        }
      }
      output.push(`${indent}}`);
      return output;
    }
    case "while":
      return [
        `${indent}while (${printExpression(statement.condition)}) {`,
        ...listStatements(statement.body).flatMap(printNested),
        `${indent}}`,
      ];
    case "do":
      return [
        `${indent}do {`,
        ...listStatements(statement.body).flatMap(printNested),
        `${indent}} while (${printExpression(statement.condition)});`,
      ];
    case "for":
      return [
        `${indent}for (${statement.initializers.map((initializer) => printExpression(initializer)).join(", ")}; ${statement.condition ? printExpression(statement.condition) : ""}; ${statement.step.map((step) => printExpression(step)).join(", ")}) {`,
        ...listStatements(statement.body).flatMap(printNested),
        `${indent}}`,
      ];
    case "switch":
      return [
        `${indent}switch (${printExpression(statement.expression)}) {`,
        ...statement.cases.flatMap((switchCase) => [
          `${createIndentation(depth + 1)}${switchCase.value ? "case " + printExpression(switchCase.value) : "default"}: {`,
          ...switchCase.body.flatMap((child) => printStatement(child, depth + 2)),
          `${createIndentation(depth + 1)}}`,
        ]),
        `${indent}}`,
      ];
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}

function printConstantValue(value: ConstantValue): string {
  return Array.isArray(value)
    ? `{${value.map(printConstantValue).join(", ")}}`
    : printExpression(value);
}

function printTopLevel(topLevel: TopLevel): string[] {
  const printBody = (body: Statement[]) =>
    body.flatMap((statement) => printStatement(statement, 1));
  switch (topLevel.kind) {
    case "define":
      return [`define ${topLevel.name} = ${printExpression(topLevel.value)};`];
    case "enum":
      return [
        `enum { ${topLevel.members.map((member) => member.name + (member.value ? " = " + printExpression(member.value) : "")).join(", ")} };`,
      ];
    case "const":
      return [
        `const ${topLevel.type} ${topLevel.name}${"[]".repeat(topLevel.dimensions)} = ${printConstantValue(topLevel.value)};`,
      ];
    case "variable":
      return [
        `int ${topLevel.declaration.items.map((item) => item.name + (item.size ? `[${printExpression(item.size)}]` : item.isArray ? "[]" : "") + (item.initializer ? " = " + printExpression(item.initializer) : "")).join(", ")};`,
      ];
    case "init":
    case "main":
      return [`${topLevel.kind} {`, ...printBody(topLevel.body), "}"];
    case "function":
      return [
        `function ${topLevel.name}(${topLevel.parameters.map((parameter) => parameter.name).join(", ")}) {`,
        ...printBody(topLevel.body),
        "}",
      ];
    case "combo":
      return [
        `${topLevel.isFast ? "fcombo" : "combo"} ${topLevel.name} {`,
        ...printBody(topLevel.body),
        "}",
      ];
    case "data":
      return [`data(${topLevel.values.map((value) => printExpression(value)).join(", ")});`];
    case "remap":
      return [`remap ${printExpression(topLevel.from)} -> ${printExpression(topLevel.to)};`];
    case "unmap":
      return [`unmap ${printExpression(topLevel.target)};`];
    default: {
      const unreachable: never = topLevel;
      return unreachable;
    }
  }
}

export function printProgram(topLevels: TopLevel[]): string {
  const lines: string[] = [];
  let previousKind: string | undefined;
  for (const topLevel of topLevels) {
    const kind =
      topLevel.kind === "variable" || topLevel.kind === "const" || topLevel.kind === "define"
        ? topLevel.kind
        : "block";
    if (lines.length && (kind !== previousKind || kind === "block")) lines.push("");
    previousKind = kind;
    lines.push(...printTopLevel(topLevel));
  }
  return lines.join("\n") + "\n";
}
