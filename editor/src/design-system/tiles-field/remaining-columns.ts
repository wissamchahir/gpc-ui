export function countRemainingColumns(spans: readonly number[], columns: number): number {
  const used = spans.reduce((total, span) => total + Math.min(span, columns), 0);
  return columns - (used % columns);
}
