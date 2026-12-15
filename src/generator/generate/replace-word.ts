const STRING_LITERAL = /("(?:[^"\\]|\\.)*")/;
const isLiteralPart = (index: number) => index % 2 === 1;
export const replaceWord = (text: string, word: string, replacement: string) =>
  text
    .split(STRING_LITERAL)
    .map((part, index) =>
      isLiteralPart(index) ? part : part.replace(new RegExp(`\\b${word}\\b`, "g"), replacement),
    )
    .join("");
