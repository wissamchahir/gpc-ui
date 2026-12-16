import { formatProblem } from "./format-problem.ts";
import type { Problem } from "./problem.ts";

const removeRepeats = (problems: readonly Problem[]): readonly Problem[] => [
  ...new Map(problems.map((problem) => [formatProblem(problem), problem])).values(),
];

export class MenuError extends Error {
  readonly problems: readonly Problem[];
  constructor(given: readonly Problem[]) {
    const problems = removeRepeats(given);
    super(
      `The menu has ${problems.length === 1 ? "a problem" : `${problems.length} problems`}:\n- ${problems.map(formatProblem).join("\n- ")}`,
    );
    this.problems = problems;
  }
}
