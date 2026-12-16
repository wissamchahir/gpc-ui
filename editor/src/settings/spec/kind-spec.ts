import type { Section } from "./section.ts";

export type KindSpec = {
  readonly key: string;
  readonly label: string;
  readonly sections: readonly Section[];
};
