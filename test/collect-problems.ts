import { readMenu } from "../src/generator/menu/read.ts";
import { MenuError } from "../src/generator/menu/error.ts";

export function collectProblems(file: unknown): string[] {
  try {
    readMenu(file);
    return [];
  } catch (error) {
    if (error instanceof MenuError) return error.problems;
    throw error;
  }
}
