import type { Field } from "./field.ts";

export type Section = {
  readonly title: string;
  readonly isOptional: boolean;
  readonly fields: readonly Field[];
};
