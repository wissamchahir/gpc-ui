import { formatQuotedList } from "../../words/quoted-list.ts";
export const UNKNOWN_KEY = "isn't a setting here";

const CHARACTERS_PER_TYPO = 3;

export function findClosest(typed: string, known: readonly string[]): string | null {
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const name of known) {
    if (name === typed) continue;
    const distance =
      name.toLowerCase() === typed.toLowerCase()
        ? 0
        : editDistance(typed.toLowerCase(), name.toLowerCase());
    if (distance < bestDistance) {
      best = name;
      bestDistance = distance;
    }
  }
  const allowed = Math.max(1, Math.floor(typed.length / CHARACTERS_PER_TYPO));
  return best !== null && bestDistance <= allowed ? best : null;
}

const readValueAt = (row: readonly number[] | undefined, index: number) => row?.[index] ?? 0;

function editDistance(from: string, to: string): number {
  const rows: number[][] = [];
  for (let fromIndex = 0; fromIndex <= from.length; fromIndex++) {
    const row: number[] = [];
    rows.push(row);
    for (let toIndex = 0; toIndex <= to.length; toIndex++) {
      if (fromIndex === 0) {
        row.push(toIndex);
        continue;
      }
      if (toIndex === 0) {
        row.push(fromIndex);
        continue;
      }
      const cost = from[fromIndex - 1] === to[toIndex - 1] ? 0 : 1;
      let distance = Math.min(
        readValueAt(rows[fromIndex - 1], toIndex) + 1,
        readValueAt(row, toIndex - 1) + 1,
        readValueAt(rows[fromIndex - 1], toIndex - 1) + cost,
      );
      if (
        fromIndex > 1 &&
        toIndex > 1 &&
        from[fromIndex - 1] === to[toIndex - 2] &&
        from[fromIndex - 2] === to[toIndex - 1]
      )
        distance = Math.min(distance, readValueAt(rows[fromIndex - 2], toIndex - 2) + 1);
      row.push(distance);
    }
  }
  return readValueAt(rows[from.length], to.length);
}

export function suggestAlternatives(typed: string, known: readonly string[]): string {
  const near = findClosest(typed, known);
  return near ? `Did you mean "${near}"?` : `Pick one of ${formatQuotedList(known)}.`;
}
