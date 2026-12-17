import { LINE_CHARACTERS } from "gpc-ui/generator/menu/limits.ts";
import { expandGlyphs } from "gpc-ui/generator/menu/measure/glyphs.ts";
import type { Controller } from "gpc-ui/generator/menu/model.ts";
import type { Overflow } from "gpc-ui/generator/menu/problem.ts";
import type { ComponentPlace, Problem, TextOverflow } from "../build/problem.ts";
import { isSamePath, type Path } from "../document/path.ts";

export type ComponentProblem = Problem & { readonly place: ComponentPlace };

type TextEntry = {
  readonly key: string;
  readonly text: string;
  readonly controller: Controller;
};

type TextReport = { readonly overflow: Overflow | null; readonly messages: readonly string[] };

const isComponentProblem = (problem: Problem): problem is ComponentProblem =>
  problem.place.kind === "component";

export const filterComponentProblems = (
  problems: readonly Problem[],
  path: Path,
): readonly ComponentProblem[] =>
  problems.filter(isComponentProblem).filter((problem) => isSamePath(problem.place.path, path));

const isAtField = (problem: ComponentProblem, key: string): boolean =>
  problem.place.field?.key === key;

export const readFieldMessages = (
  problems: readonly ComponentProblem[],
  key: string,
): readonly string[] =>
  problems.filter((problem) => isAtField(problem, key)).map((problem) => problem.message);

const measureText = (overflow: TextOverflow, { text, controller }: TextEntry): number =>
  text === overflow.text ? overflow.length : expandGlyphs(text, controller).length;

const needsMessage = ({ overflow }: ComponentProblem): boolean =>
  overflow === null || overflow.limit < LINE_CHARACTERS;

export function countText(problems: readonly ComponentProblem[], entry: TextEntry): TextReport {
  const current = problems.filter(
    (problem) =>
      isAtField(problem, entry.key) &&
      (problem.overflow === null || measureText(problem.overflow, entry) > problem.overflow.limit),
  );
  const [tightest] = current
    .flatMap(({ overflow }) => (overflow === null ? [] : [overflow]))
    .toSorted((first, second) => first.limit - second.limit);
  return {
    overflow:
      tightest === undefined
        ? null
        : { length: measureText(tightest, entry), limit: tightest.limit },
    messages: current.filter(needsMessage).map((problem) => problem.message),
  };
}

const isOutside = (problem: ComponentProblem, keys: readonly string[]): boolean =>
  problem.place.field === null || !keys.includes(problem.place.field.key);

export const readOtherMessages = (
  problems: readonly ComponentProblem[],
  keys: readonly string[],
): readonly string[] =>
  problems.filter((problem) => isOutside(problem, keys)).map((problem) => problem.message);
