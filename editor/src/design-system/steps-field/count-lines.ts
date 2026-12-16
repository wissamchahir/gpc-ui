import { LINE_CHARACTERS } from "./limits.ts";

function countParagraphLines(paragraph: string): number {
  let lines = 1;
  let length = 0;
  for (const word of paragraph.split(" ")) {
    const extended = length === 0 ? word.length : length + 1 + word.length;
    if (extended > LINE_CHARACTERS && length > 0) {
      lines += 1;
      length = word.length;
    } else {
      length = extended;
    }
  }
  return lines;
}

export const countLines = (body: string): number =>
  body.split("\n").reduce((total, paragraph) => total + countParagraphLines(paragraph), 0);
