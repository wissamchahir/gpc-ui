import { builders } from "prettier/doc";
import { printAssignment, printBinaryFlat, printExpression } from "./expression.ts";
import type { Declarator, Expression, Statement } from "../syntax.ts";

const { group, hardline, indent, join, line, softline } = builders;

const printCondition = (keyword: string, test: Expression): builders.Doc =>
  group([keyword, " (", indent([softline, printBinaryFlat(test)]), softline, ")"]);

export const printDeclarators = (declarators: readonly Declarator[]): builders.Doc => {
  const printed = declarators.map((declarator): builders.Doc => {
    const name: builders.Doc[] = [declarator.name];
    if (declarator.size) name.push("[", printExpression(declarator.size), "]");
    return declarator.value ? printAssignment(name, "=", declarator.value) : name;
  });
  const separator = declarators.some((declarator) => declarator.value) ? hardline : line;
  const [first, ...rest] = printed;
  if (first === undefined) throw new Error("Missing declarator.");
  return group([
    "int ",
    first,
    indent(rest.map((document): builders.Doc => [",", separator, document])),
    ";",
  ]);
};

export const printEntries = <Entry extends { readonly hasBlankLineBefore: boolean }>(
  statements: readonly Entry[],
  printEntry: (statement: Entry) => builders.Doc,
): builders.Doc =>
  statements.map((statement, index): builders.Doc => {
    const document = printEntry(statement);
    return index === 0
      ? document
      : [hardline, statement.hasBlankLineBefore ? hardline : "", document];
  });

export const printBlock = (body: readonly Statement[]): builders.Doc =>
  body.length === 0
    ? "{}"
    : ["{", indent([hardline, printEntries(body, printStatement)]), hardline, "}"];

const printClause = (statement: Statement): builders.Doc =>
  statement.kind === "block"
    ? [" ", printBlock(statement.body)]
    : indent([line, printStatement(statement)]);

const printStatement = (statement: Statement): builders.Doc => {
  switch (statement.kind) {
    case "expression":
      return [printExpression(statement.expression), ";"];
    case "block":
      return printBlock(statement.body);
    case "empty":
      return ";";
    case "declaration":
      return printDeclarators(statement.declarators);
    case "if": {
      const parts: builders.Doc[] = [
        group([printCondition("if", statement.test), printClause(statement.consequent)]),
      ];
      const alternate = statement.alternate;
      if (alternate) {
        parts.push(statement.consequent.kind === "block" ? " " : hardline, "else");
        if (alternate.kind === "if") parts.push(" ", printStatement(alternate));
        else parts.push(group(printClause(alternate)));
      }
      return parts;
    }
    case "while":
      return group([printCondition("while", statement.test), printClause(statement.body)]);
    case "do":
      return [
        "do",
        group(printClause(statement.body)),
        statement.body.kind === "block" ? " " : hardline,
        printCondition("while", statement.test),
        ";",
      ];
    case "for": {
      const { initial, test, update } = statement;
      if (!initial.length && !test && !update.length) {
        return group(["for (;;)", printClause(statement.body)]);
      }
      return group([
        "for (",
        group([
          indent([
            softline,
            join([",", line], initial.map(printExpression)),
            ";",
            line,
            test ? printExpression(test) : "",
            ";",
            line,
            join([",", line], update.map(printExpression)),
          ]),
          softline,
        ]),
        ")",
        printClause(statement.body),
      ]);
    }
    case "switch":
      return [
        printCondition("switch", statement.discriminant),
        " {",
        indent([
          hardline,
          printEntries(statement.cases, (entry): builders.Doc => [
            entry.test ? ["case ", printExpression(entry.test), ":"] : "default:",
            " ",
            printBlock(entry.body),
          ]),
        ]),
        hardline,
        "}",
      ];
    case "jump":
      return [statement.keyword, ";"];
    case "return":
      return statement.value ? ["return ", printExpression(statement.value), ";"] : "return;";
    default:
      return statement satisfies never;
  }
};
