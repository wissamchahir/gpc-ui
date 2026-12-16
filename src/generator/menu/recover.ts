import { MenuError } from "./error.ts";
import type { Path, Problem } from "./problem.ts";
import { SchemaError } from "./schema-error.ts";

const MAXIMUM_REPAIRS = 5;

const isNumber = (part: string | number): part is number => typeof part === "number";

const isSamePath = (first: Path, second: Path): boolean =>
  first.length === second.length && first.every((part, index) => part === second[index]);

const isInside = (path: Path, outer: Path): boolean =>
  isSamePath(path.slice(0, outer.length), outer);

const comparePaths = (first: Path, second: Path): number => {
  for (let index = 0; index < Math.min(first.length, second.length); index++) {
    const left = first[index];
    const right = second[index];
    if (left === undefined || right === undefined || left === right) continue;
    if (isNumber(left) && isNumber(right)) return left - right;
    return String(left).localeCompare(String(right));
  }
  return first.length - second.length;
};

function removeAt(value: unknown, path: Path): unknown {
  const [part, ...rest] = path;
  if (part === undefined) return value;
  if (Array.isArray(value)) {
    if (!isNumber(part)) return value;
    if (rest.length === 0) return value.filter((_, index) => index !== part);
    return value.map((entry, index) => (index === part ? removeAt(entry, rest) : entry));
  }
  if (typeof value !== "object" || value === null) return value;
  const entries: [string, unknown][] = Object.entries(value);
  return Object.fromEntries(
    entries
      .filter(([key]) => rest.length > 0 || key !== part)
      .map(([key, inner]) => [key, key === part ? removeAt(inner, rest) : inner]),
  );
}

function repair(input: unknown, removals: readonly Path[]): unknown {
  return [...removals].sort((first, second) => comparePaths(second, first)).reduce(removeAt, input);
}

function restorePath(path: Path, removals: readonly Path[]): Path {
  return path.reduce<Path>((restored, part) => {
    if (!isNumber(part)) return [...restored, part];
    const removedIndexes = removals
      .filter((removal) => removal.length === restored.length + 1 && isInside(removal, restored))
      .flatMap((removal) => removal.slice(restored.length).filter(isNumber))
      .sort((first, second) => first - second);
    const index = removedIndexes.reduce(
      (original, removed) => (removed <= original ? original + 1 : original),
      part,
    );
    return [...restored, index];
  }, []);
}

const restoreThrough = (path: Path, rounds: readonly (readonly Path[])[]): Path =>
  rounds.reduceRight(restorePath, path);

type Attempt =
  | { readonly kind: "later"; readonly problems: readonly Problem[] }
  | { readonly kind: "clean" }
  | { readonly kind: "schema"; readonly error: SchemaError }
  | { readonly kind: "unrecoverable" };

type Run = (input: unknown) => unknown;

function attempt(input: unknown, run: Run): Attempt {
  try {
    run(input);
    return { kind: "clean" };
  } catch (error) {
    if (error instanceof SchemaError) return { kind: "schema", error };
    if (error instanceof MenuError) return { kind: "later", problems: error.problems };
    return { kind: "unrecoverable" };
  }
}

function findLaterProblems(input: unknown, first: SchemaError, run: Run): readonly Problem[] {
  const rounds: Path[][] = [];
  const removed: Path[] = [];
  let current = input;
  let error = first;
  for (let repairs = 0; repairs < MAXIMUM_REPAIRS; repairs++) {
    if (error.removals.length === 0) return [];
    removed.push(...error.removals.map((path) => restoreThrough(path, rounds)));
    rounds.push([...error.removals]);
    current = repair(current, error.removals);
    const result = attempt(current, run);
    if (result.kind === "clean" || result.kind === "unrecoverable") return [];
    if (result.kind === "later")
      return result.problems
        .map((problem) => ({ ...problem, path: restoreThrough(problem.path, rounds) }))
        .filter(({ path }) => !removed.some((outer) => isInside(path, outer)));
    if (result.error.problems.length >= error.problems.length) return [];
    error = result.error;
  }
  return [];
}

export function recoverProblems<Input, Result>(
  input: Input,
  run: (input: Input) => Result,
): Result {
  try {
    return run(input);
  } catch (error) {
    if (!(error instanceof SchemaError)) throw error;
    const later = findLaterProblems(input, error, run as Run);
    if (later.length === 0) throw error;
    throw new MenuError([...error.problems, ...later]);
  }
}
