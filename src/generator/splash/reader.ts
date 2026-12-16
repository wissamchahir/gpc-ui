import { checkTextLength } from "../menu/validation/text-length.ts";
import { countCharactersThatFit } from "../menu/measure/geometry.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import type { Menu } from "../menu/model.ts";
import type { ResolvedReader } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";

const SPLASH_KEY = "splash";
const NAME_PATH = ["name"];

export function readSplash(reader: ResolvedReader): Menu["splash"] {
  const { file, reportProblem } = reader;
  const given = file.splash;
  if (!given) return null;
  const pixels = given.pixels ?? null;
  const text = pixels === null ? (given.text ?? file.name) : null;
  if (pixels !== null && given.text !== undefined)
    reportProblem(
      [SPLASH_KEY, "text"],
      `The splash already shows ${mention("pixels")}. Take out the text.`,
    );
  const font = given.font ?? "small";
  if (given.font !== undefined && pixels !== null)
    reportProblem(
      [SPLASH_KEY, "font"],
      `The font only applies to text, and the splash shows ${mention("pixels")}. Take out the font.`,
    );
  if (text !== null) {
    const textPath = given.text === undefined ? NAME_PATH : [SPLASH_KEY, "text"];
    checkText(text, textPath, reportProblem);
    const lineCharacters = countCharactersThatFit(font);
    checkTextLength(text, textPath, lineCharacters, reportProblem, ` in the ${font} font`);
  }
  return {
    pixels,
    text,
    milliseconds: convertSecondsToMilliseconds(given.seconds),
    isInverted: given.invert,
    font,
  };
}
