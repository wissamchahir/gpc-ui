import type { Problem } from "../menu/problem.ts";

const CODE_PATH = ["code"];
const SENTENCE_END = /[.!?]$/;

export const buildCodeProblem = (message: string): Problem => ({ path: CODE_PATH, message });

export const describeCodeLine = (line: number, message: string): string =>
  `Line ${line} of your code: ${message}${SENTENCE_END.test(message) ? "" : "."}`;
