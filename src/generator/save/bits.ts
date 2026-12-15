import { hashToRange } from "../hash/to-range.ts";
import type { Setting } from "../menu/model.ts";

const MAXIMUM_SAVED_BITS = 16;
const BITS_PER_WORD = 31;
const SAVE_ID_RANGE = 8388607;
const SETTING_KEY_RANGE = 65535;

export function countSavedBits(setting: Setting): number {
  const span = setting.maximum - setting.minimum;
  let bits = 1;
  while (bits < MAXIMUM_SAVED_BITS && span >> bits > 0) bits++;
  return bits;
}

interface BitPlace {
  word: number;
  shift: number;
}

export function placeSavedBits(settings: readonly Setting[]): {
  places: BitPlace[];
  wordCount: number;
} {
  const places: BitPlace[] = [];
  let word = 0;
  let used = 0;
  for (const setting of settings) {
    const bits = countSavedBits(setting);
    if (used + bits > BITS_PER_WORD) {
      word++;
      used = 0;
    }
    places.push({ word, shift: used });
    used += bits;
  }
  return { places, wordCount: settings.length ? word + 1 : 0 };
}

export function buildSaveId(name: string): number {
  return hashToRange(name, SAVE_ID_RANGE);
}

function buildKeyText(setting: Setting): string {
  const options =
    setting.style === "choice" || setting.style === "several" ? setting.options.join("\n") : "";
  return `${setting.id}|${setting.minimum}|${setting.decimals}|${options}`;
}

export function listSettingKeys(settings: readonly Setting[]): number[] {
  const used = new Set<number>();
  return settings.map((setting) => {
    const text = buildKeyText(setting);
    let key = 0;
    for (let salt = 0; key === 0 || used.has(key); salt++)
      key = hashToRange(salt === 0 ? text : `${text}#${salt}`, SETTING_KEY_RANGE);
    used.add(key);
    return key;
  });
}
