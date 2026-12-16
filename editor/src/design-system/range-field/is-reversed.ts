export type Pair = readonly [number | null, number | null];

export function isReversed([first, second]: Pair): boolean {
  return first !== null && second !== null && second <= first;
}
