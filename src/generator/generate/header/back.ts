import type { ResolvedMenu } from "../../resolve/model.ts";

export const buildBackLines = (menu: ResolvedMenu): string[] => [
  `const string BACK_TEXT = ${JSON.stringify(menu.model.words.hints.back)};`,
  `define BACK_LENGTH = ${menu.model.words.hints.back.length};`,
];
