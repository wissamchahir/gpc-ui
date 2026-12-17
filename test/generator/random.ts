import { requireValue } from "../require-value.ts";

const RANDOM_MULTIPLIER = 1664525;
const RANDOM_INCREMENT = 1013904223;
const RANDOM_SAMPLE_BITS = 24;
const RANDOM_SAMPLE_SHIFT = 8;
const RANDOM_SAMPLE_RANGE = 2 ** RANDOM_SAMPLE_BITS;
const RANDOM_SAMPLE_MASK = RANDOM_SAMPLE_RANGE - 1;

export function createRandom(seed: number) {
  let state = seed | 0;
  const next = () => {
    state = (Math.imul(state, RANDOM_MULTIPLIER) + RANDOM_INCREMENT) | 0;
    return ((state >>> RANDOM_SAMPLE_SHIFT) & RANDOM_SAMPLE_MASK) / RANDOM_SAMPLE_RANGE;
  };
  return {
    next,
    pick: <Item>(list: readonly Item[]): Item =>
      requireValue(list[Math.floor(next() * list.length)]),
    pickInteger: (low: number, high: number) => low + Math.floor(next() * (high - low + 1)),
  };
}
