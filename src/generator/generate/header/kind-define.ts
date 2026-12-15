import { KINDS } from "../../items/kinds.ts";

export const buildKindDefineLines = (): string[] =>
  KINDS.map((kind, index) => `define KIND_${kind} = ${index};`);
