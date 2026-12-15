import { checkTextLength } from "../menu/validation/text-length.ts";
import { countCharactersThatFit } from "../menu/measure/geometry.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import type { Menu } from "../menu/model.ts";
import type { ResolvedReader } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";

const SPLASH_TEXT_NAME = "splash text";

export function readSplash(reader: ResolvedReader): Menu["splash"] {
  const { file, reportProblem } = reader;
  const given = file.splash;
  if (!given) return null;
  const pixels = given.pixels ?? null;
  const text = pixels === null ? (given.text ?? file.name) : null;
  if (pixels !== null && given.text !== undefined)
    reportProblem("splash", 'use either "pixels" or "text", not both');
  const font = given.font ?? "small";
  if (given.font !== undefined && pixels !== null)
    reportProblem("splash font", '"font" is for "text"');
  if (text !== null) {
    checkText(text, SPLASH_TEXT_NAME, reportProblem);
    const lineCharacters = countCharactersThatFit(font);
    checkTextLength(text, SPLASH_TEXT_NAME, lineCharacters, reportProblem, ` in the ${font} font`);
  }
  return {
    pixels,
    text,
    milliseconds: convertSecondsToMilliseconds(given.seconds),
    isInverted: given.invert,
    font,
  };
}
