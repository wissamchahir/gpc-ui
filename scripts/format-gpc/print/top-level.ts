import { builders } from "prettier/doc";
import { printArguments, printAssignment, printExpression } from "./expression.ts";
import { printBlock, printDeclarators } from "./statements.ts";
import type { ListValue, TopLevel } from "../syntax.ts";

const { fill, group, hardline, indent, join, line } = builders;

const isNumericListValue = (value: ListValue): boolean =>
  (value.kind === "token" && /^[0-9.]/.test(value.text)) ||
  (value.kind === "prefix" && "+-".includes(value.operator) && isNumericListValue(value.operand));

const printListValue = (value: ListValue): builders.Doc => {
  if (value.kind !== "list") return printExpression(value);
  const { items } = value;
  if (items.length === 0) return "{}";
  const printed = items.map(printListValue);
  const hasRows =
    items.length > 1 && items.every((item) => item.kind === "list" && item.items.length > 1);
  const shouldBreak = value.isBrokenInSource || hasRows;
  const parts = join([",", line], printed);
  const contents: builders.Doc = items.every(isNumericListValue) ? fill(parts) : parts;
  return group(["{", indent([line, contents]), line, "}"], { shouldBreak });
};

export const printTopLevel = (topLevel: TopLevel): builders.Doc => {
  switch (topLevel.kind) {
    case "define":
      return [printAssignment(["define ", topLevel.name], "=", topLevel.value), ";"];
    case "enum":
      return group([
        "enum {",
        indent([
          hardline,
          join(
            [",", hardline],
            topLevel.members.map((member) =>
              member.value ? printAssignment(member.name, "=", member.value) : member.name,
            ),
          ),
        ]),
        hardline,
        "};",
      ]);
    case "const":
      return [
        "const ",
        topLevel.type,
        " ",
        topLevel.name,
        "[]".repeat(topLevel.dimensions),
        " = ",
        printListValue(topLevel.value),
        ";",
      ];
    case "data":
      return ["data", printArguments(topLevel.values.map(printExpression)), ";"];
    case "remap":
      return ["remap ", printExpression(topLevel.from), " -> ", printExpression(topLevel.to), ";"];
    case "unmap":
      return ["unmap ", printExpression(topLevel.target), ";"];
    case "variables":
      return printDeclarators(topLevel.declarators);
    case "section":
      return [topLevel.keyword, " ", printBlock(topLevel.body)];
    case "function":
      return [
        "function ",
        topLevel.name,
        printArguments(topLevel.parameters),
        " ",
        printBlock(topLevel.body),
      ];
    case "combo":
      return [topLevel.keyword, " ", topLevel.name, " ", printBlock(topLevel.body)];
    default:
      return topLevel satisfies never;
  }
};
