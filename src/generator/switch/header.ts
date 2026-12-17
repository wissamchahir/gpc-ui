import { readSwitchTexts } from "../menu/row/looks.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import {
  buildFittedLengthArray,
  buildNumberArray,
  buildStringArray,
} from "../declarations/arrays.ts";

export function buildSwitchTextLines(menu: ResolvedMenu): string[] {
  const { on, off } = menu.model.words;
  const switchText = readSwitchTexts(
    menu.items.map((item) => item.setting),
    menu.model.words,
  );
  return [
    buildStringArray("SWITCH_TEXT", switchText.texts),
    buildFittedLengthArray("SWITCH_TEXT_LENGTH", switchText.texts),
    buildNumberArray("ITEMS_SWITCH_TEXT", switchText.starts),
    `const string TEXT_ON = ${JSON.stringify(on)};`,
    `const string TEXT_OFF = ${JSON.stringify(off)};`,
    `define TEXT_ON_LENGTH = ${on.length};`,
    `define TEXT_OFF_LENGTH = ${off.length};`,
  ];
}
