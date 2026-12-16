import type { Path } from "./path.ts";

export type ReferenceTarget = {
  readonly path: Path;
  readonly label: string;
  readonly identifier: string | null;
};
