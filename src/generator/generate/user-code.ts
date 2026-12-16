import type { TopLevel } from "../../gpc/ast.ts";
import { parseSourceOrThrow } from "../../gpc/analyze-source.ts";
import { collectDeclaredNames } from "../../gpc/declared-names.ts";
import { MenuError } from "../menu/error.ts";
import type { Problem } from "../menu/problem.ts";
import { buildCodeProblem, describeCodeLine } from "./code-problem.ts";
import { collectNames } from "../resolve/collect-names.ts";

export const USER_CODE_MARKER = "// ==== your code ====";
const MAIN_START = "\nmain {";

export interface UserCode {
  readonly text: string;
  readonly declared: ReadonlySet<string>;
  readonly named: ReadonlySet<string>;
}

const PARSE_LINE = /^Line (\d+): (.*)$/;

function describeParseLine(line: string): Problem {
  const [, number, message] = PARSE_LINE.exec(line) ?? [];
  return buildCodeProblem(
    number === undefined || message === undefined
      ? line
      : describeCodeLine(Number(number), message),
  );
}

function parseUserSource(source: string): TopLevel[] {
  try {
    return parseSourceOrThrow(source);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new MenuError(error.message.split("\n").map(describeParseLine));
  }
}

export const readUserCodeText = (code: string | string[] | undefined): string =>
  Array.isArray(code) ? code.join("\n") : (code ?? "");

export function readUserCode(code: string | string[] | undefined): UserCode | null {
  const source = readUserCodeText(code);
  const text = source.trim();
  if (text === "") return null;
  const declarations = parseUserSource(source);
  return { text, declared: collectDeclaredNames(declarations), named: collectNames(declarations) };
}

interface LineRange {
  readonly first: number;
  readonly last: number;
}

export interface JoinedScript {
  readonly text: string;
  readonly userLines: LineRange | null;
}

const CODE_SECTION = /^\/\/ ==== your code =+$/m;
const LEGACY_EDITOR_LINE_SHIFT = 1;

const countLines = (text: string) => text.split("\n").length;

function measureCodeLines(prefix: string, code: string, shift = 0): LineRange {
  const first = countLines(prefix) + 1 + shift;
  return { first, last: first + countLines(code) - 1 };
}

export function findEditorCodeLines(script: string, code: string): LineRange | null {
  const marker = CODE_SECTION.exec(script);
  if (!marker) return null;
  const leading = countLines(/^(\s*\n)*/.exec(code)?.[0] ?? "") - 1;
  return measureCodeLines(script.slice(0, marker.index), code, LEGACY_EDITOR_LINE_SHIFT - leading);
}

export function joinUserCode(stripped: string, user: UserCode | null): JoinedScript {
  if (!user) return { text: stripped, userLines: null };
  const mainIndex = stripped.lastIndexOf(MAIN_START);
  const prefix = mainIndex === -1 ? stripped + "\n" : stripped.slice(0, mainIndex + 1);
  const suffix = mainIndex === -1 ? "" : stripped.slice(mainIndex + 1);
  const section = `${USER_CODE_MARKER}\n${user.text}\n\n`;
  const previousMarker = prefix.indexOf(USER_CODE_MARKER);
  const userLines = measureCodeLines(
    previousMarker < 0 ? prefix : prefix.slice(0, previousMarker),
    user.text,
  );
  return { text: prefix + section + suffix, userLines };
}
