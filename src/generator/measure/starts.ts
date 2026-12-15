export const listStarts = (counts: readonly number[]) =>
  counts.map((_, index) => counts.slice(0, index).reduce((sum, count) => sum + count, 0));
