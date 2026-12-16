import type { z } from "zod";
import { buildStrictObject } from "./strict-object.ts";
import { allowText } from "./require/text.ts";

const WORDS_MESSAGE = "Use text for each word you change.";

const allowWord = () => allowText();

const buildWordGroup = <Shape extends z.core.$ZodLooseShape>(shape: Shape) =>
  buildStrictObject(shape, WORDS_MESSAGE).optional();

export const wordsSchema = buildStrictObject(
  {
    yes: allowWord(),
    no: allowWord(),
    on: allowWord(),
    off: allowWord(),
    picked: allowWord(),
    profile: allowWord(),
    hints: buildWordGroup({
      open: allowWord(),
      flip: allowWord(),
      change: allowWord(),
      run: allowWord(),
      hold: allowWord(),
      toggle: allowWord(),
      pick: allowWord(),
      back: allowWord(),
      fold: allowWord(),
      unfold: allowWord(),
      edit: allowWord(),
      done: allowWord(),
    }),
    steps: buildWordGroup({ previous: allowWord(), next: allowWord(), finish: allowWord() }),
    digits: buildWordGroup({ keep: allowWord(), cancel: allowWord(), to: allowWord() }),
    name: buildWordGroup({
      save: allowWord(),
      back: allowWord(),
      case: allowWord(),
      empty: allowWord(),
    }),
    popup: buildWordGroup({
      reset: allowWord(),
      cancel: allowWord(),
      rename: allowWord(),
      copy: allowWord(),
    }),
    titles: buildWordGroup({ rename: allowWord(), copy: allowWord() }),
    messages: buildWordGroup({ reset: allowWord(), copied: allowWord() }),
    whenHelp: buildWordGroup({ on: allowWord(), off: allowWord(), value: allowWord() }),
    onlyHelp: buildWordGroup({ ps5: allowWord(), playstation: allowWord(), xbox: allowWord() }),
  },
  WORDS_MESSAGE,
);

export type WordsFile = z.infer<typeof wordsSchema>;
