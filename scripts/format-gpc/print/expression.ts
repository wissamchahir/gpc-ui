import { builders } from "prettier/doc";
import { findPrecedence } from "../operators.ts";
import type { Expression } from "../syntax.ts";

const { group, indent, join, line, softline } = builders;

const readLeadingToken = (expression: Expression): string => {
  switch (expression.kind) {
    case "token":
      return expression.text;
    case "parenthesized":
      return "(";
    case "call":
    case "index":
      return expression.name;
    case "prefix":
      return expression.operator;
    case "postfix":
      return readLeadingToken(expression.operand);
    case "binary":
      return readLeadingToken(expression.left);
    case "assignment":
      return readLeadingToken(expression.target);
    case "conditional":
      return readLeadingToken(expression.test);
    default:
      return expression satisfies never;
  }
};

const collectBinaryParts = (expression: Expression & { kind: "binary" }): builders.Doc[] => {
  const level = findPrecedence(expression.operator);
  const left =
    expression.left.kind === "binary" && findPrecedence(expression.left.operator) === level
      ? collectBinaryParts(expression.left)
      : [printExpression(expression.left)];
  return [...left, " ", expression.operator, line, printExpression(expression.right)];
};

const printBinary = (expression: Expression & { kind: "binary" }): builders.Doc => {
  const [first, ...rest] = collectBinaryParts(expression);
  if (first === undefined) throw new Error("Missing left operand.");
  return group([first, indent(rest)]);
};

export const printBinaryFlat = (expression: Expression): builders.Doc =>
  expression.kind === "binary"
    ? group(collectBinaryParts(expression))
    : printExpression(expression);

export const printArguments = (values: readonly builders.Doc[]): builders.Doc =>
  values.length === 0
    ? "()"
    : group(["(", indent([softline, join([",", line], [...values])]), softline, ")"]);

export const printAssignment = (
  target: builders.Doc,
  operator: string,
  value: Expression,
): builders.Doc => {
  if (value.kind === "binary") {
    return group([target, " ", operator, group(indent([line, printBinaryFlat(value)]))]);
  }
  return [target, " ", operator, " ", printExpression(value)];
};

export const printExpression = (expression: Expression): builders.Doc => {
  switch (expression.kind) {
    case "token":
      return expression.text;
    case "parenthesized":
      return ["(", printExpression(expression.inner), ")"];
    case "call":
      return [expression.name, printArguments(expression.arguments.map(printExpression))];
    case "index":
      return [
        expression.name,
        ...expression.indexes.map((index): builders.Doc => ["[", printExpression(index), "]"]),
      ];
    case "prefix": {
      const operand = readLeadingToken(expression.operand);
      const shouldSeparateOperator =
        "+-".includes(expression.operator.charAt(0)) && operand[0] === expression.operator[0];
      return [
        expression.operator,
        shouldSeparateOperator ? " " : "",
        printExpression(expression.operand),
      ];
    }
    case "postfix":
      return [printExpression(expression.operand), expression.operator];
    case "binary":
      return printBinary(expression);
    case "assignment":
      return printAssignment(
        printExpression(expression.target),
        expression.operator,
        expression.value,
      );
    case "conditional":
      return group([
        printExpression(expression.test),
        indent([
          line,
          "? ",
          printExpression(expression.consequent),
          line,
          ": ",
          printExpression(expression.alternate),
        ]),
      ]);
    default:
      return expression satisfies never;
  }
};
