import { Diagnostics } from "../../src/gpc/diagnostics.ts";
import { lex } from "../../src/gpc/lexer/lex.ts";

export const findGpcCommentLines = (source: string): number[] => {
  const lines: number[] = [];
  lex(source, new Diagnostics(), (line) => lines.push(line));
  return lines;
};
