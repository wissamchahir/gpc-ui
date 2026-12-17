import { FIRST_GLYPH_CODE, LAST_GLYPH_CODE } from "../../../simulator/display/font.ts";
import { GLYPH_TOKEN_PATTERN, NAMES } from "./glyphs.ts";
import { HELP_CHARACTERS, LINE_CHARACTERS, TEXT_LINES } from "../limits.ts";
import type { TextLine } from "../model.ts";
import type { ReportProblem } from "../reader.ts";
import type { Overflow, Path } from "../problem.ts";
import { NEEDS_TEXT } from "../schema/require/text.ts";

const BOX_SIDE = 1;
export const BOX_FIRST = 2;
export const BOX_LAST = 4;
const BOX_MARGIN = 2;
const HEADING_MARGIN = 4;
const ROW_GAP = 2;
const BOX_MARKUP = "|";
const HEADING_MARKUP = "# ";
const LIT_MARKUP = "* ";
const ROW_PATTERN = /^(.*?)\s*=>\s*(.+)$/;

type TextAlign = "left" | "center";
export const PREVIEW_CHARACTERS = 20;

export const canDisplayCharacter = (character: string) =>
  character.charCodeAt(0) >= FIRST_GLYPH_CODE &&
  character.charCodeAt(0) <= LAST_GLYPH_CODE &&
  character !== '"' &&
  character !== "\\";

export function checkText(text: string, where: Path, reportProblem: ReportProblem): void {
  if (text.length === 0) {
    reportProblem(where, NEEDS_TEXT);
    return;
  }
  const invalidCharacter = [...text].find((character) => !canDisplayCharacter(character));
  if (invalidCharacter !== undefined)
    reportProblem(
      where,
      `The Zen can't show the character ${JSON.stringify(invalidCharacter)} in "${text}". Use plain letters, digits and punctuation, without " or \\.`,
    );
  const unknownGlyph = GLYPH_TOKEN_PATTERN.exec(text);
  if (unknownGlyph)
    reportProblem(
      where,
      `"${unknownGlyph[0]}" isn't a button name. Use ${NAMES.map((name) => `{${name}}`).join(
        ", ",
      )} or an Xbox name.`,
    );
}

export function checkHelpLength(help: string, where: Path, reportProblem: ReportProblem): void {
  if (help.length > HELP_CHARACTERS)
    reportProblem(
      where,
      `"${help.slice(0, PREVIEW_CHARACTERS)}..." is ${help.length} characters, and only ${HELP_CHARACTERS} fit. Shorten it.`,
      measureOverflow(help, HELP_CHARACTERS),
    );
}

export const measureOverflow = (text: string, limit: number): Overflow => ({
  length: text.length,
  limit,
});

export const describeTooLong = (text: string, limit: number, place = ""): string =>
  `"${text}" is ${text.length} characters, and only ${limit} fit${place}. Shorten it.`;

export function flattenLines(text: string): string {
  return text.replace(/\n/g, " ");
}

export function checkTextFits(
  text: string,
  where: Path,
  limit: number,
  reportProblem: ReportProblem,
): void {
  checkText(text, where, reportProblem);
  if (text.length > limit)
    reportProblem(where, describeTooLong(text, limit), measureOverflow(text, limit));
}

export function markLines(
  body: string,
  width: number,
  align: TextAlign = "left",
): { lines: string[]; lineKinds: TextLine[]; problems: string[] } {
  const problems: string[] = [];
  const reportProblem = (message: string) => problems.push(message);
  const lines: string[] = [];
  const lineKinds: TextLine[] = [];
  const source = body.split("\n");
  source.forEach((rawLine, position) => {
    const isBoxed = rawLine.startsWith(BOX_MARKUP);
    const text = isBoxed ? rawLine.slice(BOX_MARKUP.length).trimStart() : rawLine;
    const room = isBoxed ? width - BOX_MARGIN : width;
    const start = lines.length;
    const push = (line: string, kind: TextLine["kind"], value = 0) => {
      const padding =
        align === "center" && kind !== "heading" && kind !== "row"
          ? " ".repeat(Math.floor((room - line.length) / 2))
          : "";
      lines.push(padding + line);
      lineKinds.push({ kind, value, box: isBoxed ? BOX_SIDE : 0 });
    };
    const [, rowLabel, rowValue] = ROW_PATTERN.exec(text) ?? [];
    if (text.startsWith(HEADING_MARKUP)) {
      const heading = text.slice(HEADING_MARKUP.length).trim();
      if (heading.length > room - HEADING_MARGIN)
        reportProblem(describeTooLong(heading, room - HEADING_MARGIN, " in a heading"));
      push(heading, "heading", heading.length);
    } else if (rowLabel !== undefined && rowValue !== undefined) {
      const label = rowLabel.trim();
      const value = rowValue.trim();
      if (label.length + value.length + ROW_GAP > room)
        reportProblem(
          `"${label} => ${value}" needs ${label.length + value.length + ROW_GAP} characters, and only ${room} fit. Shorten it.`,
        );
      push(
        label + " ".repeat(Math.max(1, room - label.length - value.length)) + value,
        "row",
        value.length,
      );
    } else if (text.startsWith(LIT_MARKUP)) {
      for (const line of wrap(text.slice(LIT_MARKUP.length), room)) push(line, "lit");
    } else {
      for (const line of wrap(text, room)) push(line, "plain");
    }
    if (isBoxed) {
      const isBoxedBefore = source[position - 1]?.startsWith(BOX_MARKUP) ?? false;
      const isBoxedAfter = source[position + 1]?.startsWith(BOX_MARKUP) ?? false;
      const firstLine = lineKinds[start];
      const lastLine = lineKinds.at(-1);
      if (!isBoxedBefore && firstLine) firstLine.box |= BOX_FIRST;
      if (!isBoxedAfter && lastLine) lastLine.box |= BOX_LAST;
    }
  });
  return { lines, lineKinds, problems };
}

export function layoutText(
  body: string,
  align: TextAlign,
  reportProblem: (message: string) => void,
): { lines: string[]; lineKinds: TextLine[] } {
  const attempt = (width: number) => markLines(body, width, align);
  const full = attempt(LINE_CHARACTERS);
  const hasMarks = full.lineKinds.some((line) => line.kind !== "plain" || line.box !== 0);
  const { lines, lineKinds, problems } =
    full.lines.length > (hasMarks ? TEXT_LINES - 1 : TEXT_LINES)
      ? attempt(LINE_CHARACTERS - 1)
      : full;
  problems.forEach(reportProblem);
  return { lines, lineKinds };
}

export function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      while (word.length > width) {
        if (line) {
          lines.push(line);
          line = "";
        }
        lines.push(word.slice(0, width));
        word = word.slice(width);
      }
      if (!line) line = word;
      else if (line.length + 1 + word.length <= width) line += ` ${word}`;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  while (lines.length > 1 && lines.at(-1) === "") lines.pop();
  return lines;
}
