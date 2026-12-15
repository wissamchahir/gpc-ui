import type { ConstantType } from "../gpc/ast.ts";
import type { Zen } from "./runtime/zen.ts";

export type Evaluator = (zen: Zen) => number;

export const SIGNAL_NONE = 0;
export const SIGNAL_BREAK = 1;
export const SIGNAL_CONTINUE = 2;
export const SIGNAL_RETURN = 3;

export const POOL_BASE = 0x4000;

export type PoolRecord =
  | { readonly kind: "string"; readonly text: string }
  | {
      readonly kind: "image";
      readonly width: number;
      readonly height: number;
      readonly bytes: readonly number[];
    }
  | { readonly kind: "adt"; readonly bytes: readonly number[] };

export interface ConstantData {
  readonly name: string;
  readonly type: ConstantType;
  readonly dimensions: number[];
  readonly values: number[];
  readonly address: number;
  isUsed: boolean;
  readonly line: number;
  readonly column: number;
}

export interface FunctionInformation {
  readonly name: string;
  readonly parameterCount: number;
  run: Evaluator | null;
  isCalled: boolean;
}

export type Reference =
  | {
      readonly kind: "global";
      readonly name: string;
      readonly slot: number;
      readonly size: number | null;
    }
  | { readonly kind: "parameter"; readonly name: string; readonly index: number }
  | { readonly kind: "const"; readonly value: number }
  | { readonly kind: "constantData"; readonly data: ConstantData }
  | { readonly kind: "combo"; readonly index: number }
  | { readonly kind: "function"; readonly functionInformation: FunctionInformation }
  | { readonly kind: "builtin"; readonly name: string };

export type ComboStep =
  | { readonly kind: "wait"; readonly milliseconds: Evaluator }
  | { readonly kind: "call"; readonly combo: number }
  | { readonly kind: "execute"; readonly run: Evaluator };

export interface ComboDefinition {
  readonly name: string;
  readonly index: number;
  readonly steps: readonly ComboStep[];
}

export interface VariableEntry {
  readonly slot: number;
  readonly size: number | null;
}

export interface Remap {
  readonly from: number;
  readonly to: number;
}

export interface Program {
  readonly memorySize: number;
  readonly initialMemory: Int32Array;
  readonly variables: Map<string, VariableEntry>;
  readonly initializers: readonly Evaluator[];
  readonly mains: readonly Evaluator[];
  readonly combos: readonly ComboDefinition[];
  readonly remaps: readonly Remap[];
  readonly unmaps: readonly number[];
  readonly dataBytes: Uint8Array;
  readonly pool: readonly PoolRecord[];
}
