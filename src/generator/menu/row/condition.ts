import type { Row } from "../model.ts";

export const NO_CONDITION = 0;
const CONDITION_INDEX_OFFSET = 1;

export function isInvertedCondition(condition: number): boolean {
  return condition < 0;
}

export function findConditionIndex(condition: number): number {
  return Math.abs(condition) - CONDITION_INDEX_OFFSET;
}

export function encodeCondition(index: number, sense: "normal" | "inverted" = "normal"): number {
  const offset = index + CONDITION_INDEX_OFFSET;
  return sense === "inverted" ? -offset : offset;
}

export function setSpaceRowConditions(spaceRows: readonly Row[], condition: number): void {
  for (const spaceRow of spaceRows) spaceRow.when = condition;
}
