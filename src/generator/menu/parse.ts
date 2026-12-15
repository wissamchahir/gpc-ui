import type { ParsedMenuFile } from "./schema/file.ts";
import { menuFileSchema } from "./schema/file.ts";
import { describeIssues } from "./schema/describe/issues.ts";
import { MenuError } from "./error.ts";

export function parseMenuFile(input: unknown): ParsedMenuFile {
  const result = menuFileSchema.safeParse(input);
  if (result.success) return result.data;
  throw new MenuError([...new Set(describeIssues(result.error.issues))]);
}
