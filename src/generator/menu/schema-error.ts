import { MenuError } from "./error.ts";
import type { Path } from "./problem.ts";
import type { Failure } from "./schema/describe/issues.ts";

export class SchemaError extends MenuError {
  readonly removals: readonly Path[];
  constructor(failures: readonly Failure[]) {
    super(failures.map(({ problem }) => problem));
    this.removals = failures.flatMap(({ removals }) => removals);
  }
}
