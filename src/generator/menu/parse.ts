import type { ParsedMenuFile } from "./schema/file.ts";
import { menuFileSchema } from "./schema/file.ts";
import { findFailures } from "./schema/describe/issues.ts";
import { SchemaError } from "./schema-error.ts";

export function parseMenuFile(input: unknown): ParsedMenuFile {
  const result = menuFileSchema.safeParse(input);
  if (result.success) return result.data;
  throw new SchemaError(findFailures(result.error.issues));
}
