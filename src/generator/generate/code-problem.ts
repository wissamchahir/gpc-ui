import type { Problem } from "../menu/problem.ts";

const CODE_KEY = "code";
const SENTENCE_END = /[.!?]$/;

const finishSentence = (message: string): string =>
  SENTENCE_END.test(message) ? message : `${message}.`;

export const buildCodeProblem = (message: string): Problem => ({
  path: [CODE_KEY],
  message: finishSentence(message),
});

export const buildCodeLineProblem = (line: number, message: string, hint = ""): Problem => ({
  path: [CODE_KEY, line - 1],
  message: `${finishSentence(message)}${hint}`,
});
