import type { FunctionEntry } from "./symbols.ts";

export interface Context {
  readonly functionEntry: FunctionEntry | null;
  readonly owner: string;
  readonly isInCombo: boolean;
  readonly isComboRoot: boolean;
  readonly loopDepth: number;
  readonly switchDepth: number;
  readonly isInInit: boolean;
}

const CONSTANT_OWNER = "const";

export const findParameters = (context: Context): ReadonlyMap<string, number> | null =>
  context.functionEntry?.parameters ?? null;

export function createContext(overrides: Pick<Context, "owner"> & Partial<Context>): Context {
  return {
    functionEntry: null,
    isInCombo: false,
    isComboRoot: false,
    loopDepth: 0,
    switchDepth: 0,
    isInInit: false,
    ...overrides,
  };
}

export const constantContext = createContext({ owner: CONSTANT_OWNER });
