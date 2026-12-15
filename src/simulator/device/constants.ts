import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";

const { SPVAR_1, SPVAR_64 } = GENERATED_CONSTANTS;
const SLOT_COUNT = SPVAR_64 - SPVAR_1 + 1;
const table = new Map<string, number>(Object.entries(GENERATED_CONSTANTS));

export function findConstantValue(name: string): number | undefined {
  return table.get(name);
}

export function hasConstant(name: string): boolean {
  return table.has(name);
}

export function listConstantNames(): string[] {
  return [...table.keys()];
}

export function findSpvarSlot(value: number): number {
  const slot = value - SPVAR_1 + 1;
  return slot >= 1 && slot <= SLOT_COUNT ? slot : 0;
}
