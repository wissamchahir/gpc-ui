import type { Statement } from "../../gpc/ast.ts";

export interface Facts {
  readonly defines: Map<string, number>;
  readonly arrays: Map<string, { values: number[]; set: Set<number> }>;
  readonly singleStrings: Set<string>;
  readonly functions: Map<string, { parameters: { name: string }[]; body: Statement[] }>;
  readonly scalars: Map<string, number>;
  readonly arraySizes: Map<string, number>;
  readonly constantVariables: Map<string, number>;
  readonly functionWrites: Map<string, Set<string>>;
  readonly functionReads: Map<string, Set<string>>;
  readonly pureFunctions: Set<string>;
  readonly pinned: Set<string>;
  readonly valueSets: ValueSets;
  readonly ranges: Map<string, ValueRange>;
}

export type ValueRange = [number, number];

export type ValueSets = Map<string, Set<number>>;

export type FoldingFacts = Pick<
  Facts,
  | "arrays"
  | "arraySizes"
  | "constantVariables"
  | "defines"
  | "functions"
  | "pureFunctions"
  | "ranges"
  | "scalars"
  | "singleStrings"
  | "valueSets"
>;
