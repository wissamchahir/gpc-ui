import type { ItemModel } from "../resolve/model.ts";

export const KIND_NUMBER = {
  SWITCH: 0,
  NUMBER: 1,
  CHOICE: 2,
  SUBMENU: 3,
  BUTTON: 4,
  PROFILE: 5,
  HEADER: 6,
  INFO: 7,
  METER: 8,
  INFO_SWITCH: 9,
  INFO_NUMBER: 10,
  FOLD: 11,
  SEVERAL: 12,
  PICK: 13,
  RANGE: 14,
  BAR: 15,
  TRACE: 16,
  SPACE: 17,
  CHOOSE: 18,
  SEGMENTS: 19,
  RADIO: 20,
  OPTION: 21,
} as const;

type KindName = keyof typeof KIND_NUMBER;

export const KINDS: readonly KindName[] = Object.keys(KIND_NUMBER)
  .filter((name): name is KindName => Object.hasOwn(KIND_NUMBER, name))
  .sort((left, right) => KIND_NUMBER[left] - KIND_NUMBER[right]);

export const SETTING_KINDS: readonly number[] = [
  KIND_NUMBER.SWITCH,
  KIND_NUMBER.NUMBER,
  KIND_NUMBER.CHOICE,
];

export const ARROW_KINDS: readonly number[] = [
  KIND_NUMBER.NUMBER,
  KIND_NUMBER.CHOICE,
  KIND_NUMBER.PROFILE,
];

export const METER_SHAPES: readonly number[] = [
  KIND_NUMBER.METER,
  KIND_NUMBER.BAR,
  KIND_NUMBER.TRACE,
];

export const isSettingItem = (item: ItemModel) => SETTING_KINDS.includes(item.kind);
