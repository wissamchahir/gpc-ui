import type { ComponentPlace, Problem } from "../build/problem.ts";
import { isSamePath, type Path } from "../document/path.ts";

export type ComponentProblem = { readonly message: string; readonly place: ComponentPlace };

const isComponentProblem = (problem: Problem): problem is ComponentProblem =>
  problem.place.kind === "component";

export const filterComponentProblems = (
  problems: readonly Problem[],
  path: Path,
): readonly ComponentProblem[] =>
  problems.filter(isComponentProblem).filter((problem) => isSamePath(problem.place.path, path));

export const readFieldMessages = (
  problems: readonly ComponentProblem[],
  key: string,
): readonly string[] =>
  problems.filter((problem) => problem.place.field?.key === key).map((problem) => problem.message);

const isOutside = (problem: ComponentProblem, keys: readonly string[]): boolean =>
  problem.place.field === null || !keys.includes(problem.place.field.key);

export const readOtherMessages = (
  problems: readonly ComponentProblem[],
  keys: readonly string[],
): readonly string[] =>
  problems.filter((problem) => isOutside(problem, keys)).map((problem) => problem.message);
