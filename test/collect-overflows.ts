import { MenuError } from "../src/generator/menu/error.ts";
import type { Overflow } from "../src/generator/menu/problem.ts";
import { readMenu } from "../src/generator/menu/read.ts";

type KeyOverflow = Overflow & { readonly key: string | number | undefined };

export function collectOverflows(file: unknown): KeyOverflow[] {
  try {
    readMenu(file);
    return [];
  } catch (error) {
    if (!(error instanceof MenuError)) throw error;
    return error.problems.flatMap(({ path, overflow }) =>
      overflow === undefined ? [] : [{ key: path.at(-1), ...overflow }],
    );
  }
}
