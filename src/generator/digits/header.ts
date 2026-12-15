import type { ResolvedMenu } from "../resolve/model.ts";
import { findNumberItems } from "../number/header.ts";

const MINIMUM_DIGIT_COUNT = 1;

const countDigits = (value: number) => String(value).length;

export function buildDigitLines({ items }: ResolvedMenu): string[] {
  const numberItems = findNumberItems(items);
  return [
    `define NUMBER_DIGITS_MINIMUM = ${numberItems.length ? Math.min(...numberItems.map((item) => countDigits(item.minimum))) : MINIMUM_DIGIT_COUNT};`,
    `define NUMBER_DIGITS_MAXIMUM = ${numberItems.length ? Math.max(...numberItems.map((item) => countDigits(item.maximum))) : MINIMUM_DIGIT_COUNT};`,
  ];
}
