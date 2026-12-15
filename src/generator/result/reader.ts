import { buildPlainLine, addFinish } from "../action/finish.ts";
import { checkTextLength } from "../menu/validation/text-length.ts";
import { joinQuoted } from "../words/quoted-list.ts";
import { RESULT_ICONS } from "../menu/schema/full-look.ts";
import { expandGlyphs } from "../menu/measure/glyphs.ts";
import { LINE_CHARACTERS, RESULT_LINES } from "../menu/limits.ts";
import type { ItemOf, Reader, ScreenSlot } from "../menu/reader.ts";
import { addReservedScreen, readScreenTitle } from "../menu/reader.ts";
import { checkText, wrap } from "../menu/measure/text.ts";

const BUTTON_GLYPH_WIDTH = 2;

const DEFAULT_RESULT_ICON = "info";

const DEFAULT_RESULT_BUTTON = "OK";

export function addResult(reader: Reader, item: ItemOf<"text">, where: string): ScreenSlot {
  const { reportProblem, say, controller } = reader;
  const label = item.text;
  const target = addReservedScreen(reader, readScreenTitle(item, label), "result", where);
  const icon =
    item.icon === undefined
      ? RESULT_ICONS.indexOf(DEFAULT_RESULT_ICON)
      : RESULT_ICONS.findIndex((name) => name === item.icon);
  if (icon < 0) reportProblem(where, `"icon" for a result is ${joinQuoted(RESULT_ICONS)}`);
  if (item.align !== undefined || item.roll !== undefined)
    reportProblem(where, 'a result screen is one centered line, so it has no "align" or "roll"');
  const body = say(item.body);
  checkText(body, `${where} body`, reportProblem);
  const lines = wrap(body, LINE_CHARACTERS);
  if (lines.length > RESULT_LINES)
    reportProblem(
      `${where} body`,
      `a result is one line of text, at most ${RESULT_LINES} when it wraps; this takes ${lines.length}`,
    );
  const word = say(item.button ?? DEFAULT_RESULT_BUTTON);
  checkText(word, `${where} button`, reportProblem);
  checkTextLength(
    word,
    `${where} button`,
    LINE_CHARACTERS - BUTTON_GLYPH_WIDTH,
    reportProblem,
    " beside the button's glyph",
  );
  const centerText = (text: string) =>
    " ".repeat(Math.max(0, Math.floor((LINE_CHARACTERS - text.length) / 2))) + text;
  const { screen } = target;
  screen.lines = [
    ...lines.map(centerText),
    centerText(`${expandGlyphs("{cross}", controller)} ${word}`),
  ];
  screen.lineKinds = screen.lines.map(buildPlainLine);
  screen.argument = addFinish(reader, item.do, Math.max(icon, 0), where);
  return target;
}
