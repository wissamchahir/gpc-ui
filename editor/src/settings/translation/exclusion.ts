import type { Occupant } from "./occupant.ts";

export type Exclusion = {
  readonly kindKey: string;
  readonly first: readonly Occupant[];
  readonly second: readonly Occupant[];
  readonly isFirstProtected: boolean;
};
