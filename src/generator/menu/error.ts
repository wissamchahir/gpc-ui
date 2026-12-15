export class MenuError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(
      `The menu has ${problems.length === 1 ? "a problem" : `${problems.length} problems`}:\n- ${problems.join("\n- ")}`,
    );
    this.problems = problems;
  }
}
