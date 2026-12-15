import type { LibraryPart } from "../library/part.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";

const isAsking = (question: string) => question !== "";

export const dialogPart: LibraryPart = {
  name: "dialog",
  file: "dialog/library",
  isUsed: (menu) => menu.items.some((item) => isAsking(item.confirm)),
  buildHeader: (menu) => {
    const { yes, no } = menu.model.words;
    const answers = [yes, no];
    const itemQuestions = menu.items.map((item) => item.confirm);
    const questions = [...new Set(itemQuestions.filter(isAsking))];
    const questionIndexes = itemQuestions.map((question) =>
      isAsking(question) ? questions.indexOf(question) : 0,
    );
    const firstQuestionIndex = itemQuestions.findIndex(isAsking);
    const lastQuestionIndex = itemQuestions.findLastIndex(isAsking);
    return [
      buildByteArray(
        "ITEMS_ASKS",
        itemQuestions.map((question) => encodeFlag(isAsking(question))),
      ),
      `define QUESTION_FIRST = ${firstQuestionIndex};`,
      buildByteArray(
        "ITEMS_QUESTION",
        questionIndexes.slice(firstQuestionIndex, lastQuestionIndex + 1),
      ),
      ...buildTextArrays("QUESTION_TEXT", "QUESTION_LENGTH", questions),
      ...buildTextArrays("ANSWER_TEXT", "ANSWER_LENGTH", answers),
      `define ANSWER_CHARACTERS = ${Math.max(yes.length, no.length)};`,
    ];
  },
  placeholders: [
    { kind: "function", name: "cancel_dialog" },
    { kind: "function", name: "has_dialog_question", result: "FALSE" },
    { kind: "function", name: "is_dialog_showing", result: "FALSE" },
    { kind: "function", name: "open_dialog" },
    { kind: "function", name: "handle_dialog" },
    { kind: "function", name: "draw_dialog" },
  ],
};
