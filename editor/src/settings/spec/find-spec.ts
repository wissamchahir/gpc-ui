import type { KindSpec } from "./kind-spec.ts";
import { SPECS } from "./specs.ts";

export const findSpec = (kindKey: string): KindSpec | null =>
  SPECS.find((spec) => spec.key === kindKey) ?? null;
