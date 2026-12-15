import { listSettingKeys, countSavedBits, placeSavedBits } from "../save/bits.ts";
import type { Setting } from "../menu/model.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import {
  buildFittedLengthArray,
  buildNumberArray,
  buildStringArray,
} from "../declarations/arrays.ts";
import { findItemSlot } from "../items/slots.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { HIGH_SUFFIX, LOW_SUFFIX } from "../declarations/range-suffixes.ts";
import { findBlocksStart } from "../save/blocks.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

const SAVE_FORMAT = 0xb1;

const PREFIX_MASK = 0xfffff;

const PREFIX_LEFT_SHIFT = 5;

const PREFIX_RIGHT_SHIFT = 15;

const FIELD_SHIFT = 8;

const MAXIMUM_PREFIXED_KEYS = 20;

function buildPrefixes(keys: number[]): { prefixes: number[]; check: number } {
  const prefixes = [0];
  let checksum = 0;
  for (const key of keys) {
    checksum =
      ((checksum << PREFIX_LEFT_SHIFT) ^ (checksum >>> PREFIX_RIGHT_SHIFT) ^ key) & PREFIX_MASK;
    prefixes.push(checksum);
  }
  return { prefixes, check: checksum };
}

function findSettingSlot(setting: Setting, items: ResolvedMenu["items"]): number {
  const isHigh = setting.isHidden && setting.id.endsWith(HIGH_SUFFIX);
  const owner = isHigh ? `${setting.id.slice(0, -HIGH_SUFFIX.length)}${LOW_SUFFIX}` : setting.id;
  return (
    findItemSlot(
      items,
      items.findIndex((item) => item.setting?.id === owner && item.kind !== KIND_NUMBER.PICK),
    ) + (isHigh ? 1 : 0)
  );
}

export function buildSaveLines(menu: ResolvedMenu): string[] {
  const { save, items } = menu;
  const settings = save?.settings ?? [];
  const profiles = save?.profiles ?? 0;
  const profileNames = save?.profileNames ?? [];
  const keys = listSettingKeys(settings);
  const { prefixes, check } = buildPrefixes(keys);
  const { places, wordCount } = placeSavedBits(settings);
  return [
    `define SAVE_PREFIXES = ${encodeFlag(keys.length <= MAXIMUM_PREFIXED_KEYS)};`,
    `const int32 SAVE_PREFIX[] = {${prefixes.map((prefix, count) => (prefix << FIELD_SHIFT) | count).join(", ")}};`,
    `define IS_SAVING_ENABLED = ${encodeFlag(save !== null)};`,
    `define SAVE_LOAD = ${encodeFlag(save?.shouldLoad === true)};`,
    `define SAVE_ON_CHANGE = ${encodeFlag(save?.on === "change")};`,
    `define SAVE_ITEM_COUNT = ${settings.length};`,
    `define HAS_PROFILES = ${encodeFlag(profiles > 0)};`,
    `define PROFILE_COUNT = ${Math.max(profiles, 1)};`,
    `define BLOCKS_START = ${findBlocksStart(profiles)};`,
    `define SAVE_HEADER = ${((save?.id ?? 0) << FIELD_SHIFT) | SAVE_FORMAT};`,
    `define SAVE_LAYOUT = ${(check << FIELD_SHIFT) | settings.length};`,
    buildNumberArray(
      "SAVE_ITEM",
      settings.map((setting) => findSettingSlot(setting, items)),
    ),
    `define SAVE_WORD_COUNT = ${wordCount};`,
    buildNumberArray(
      "SAVE_WORD_INDEX",
      places.map((place) => place.word),
    ),
    buildNumberArray(
      "SAVE_SHIFT",
      places.map((place) => place.shift),
    ),
    buildNumberArray("SAVE_BITS", settings.map(countSavedBits)),
    buildNumberArray(
      "SAVE_CLAMP",
      settings.map((setting) =>
        encodeFlag(2 ** countSavedBits(setting) - 1 > setting.maximum - setting.minimum),
      ),
    ),
    buildNumberArray(
      "SAVE_MINIMUM",
      settings.map((setting) => setting.minimum),
    ),
    buildNumberArray(
      "SAVE_MAXIMUM",
      settings.map((setting) => setting.maximum),
    ),
    buildNumberArray("SAVE_KEY", keys),
    buildStringArray("PROFILE_NAME", profileNames),
    buildFittedLengthArray("PROFILE_LENGTH", profileNames),
  ];
}
