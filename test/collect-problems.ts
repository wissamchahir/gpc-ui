import { readMenu } from "../src/generator/menu/read.ts";
import { MenuError } from "../src/generator/menu/error.ts";
import { formatProblem } from "../src/generator/menu/format-problem.ts";

export function collectProblems(file: unknown): string[] {
  try {
    readMenu(file);
    return [];
  } catch (error) {
    if (error instanceof MenuError) return error.problems.map(formatProblem);
    throw error;
  }
}
