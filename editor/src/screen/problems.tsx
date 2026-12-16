import type { Problem } from "../build/problem.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import type { Path } from "../document/path.ts";
import "./problems.css";

type ProblemsProperties = {
  problems: readonly Problem[];
  className: string;
  onSelect: (path: Path) => void;
};

const formatCount = (count: number): string => (count === 1 ? "1 problem" : `${count} problems`);

export function Problems({ problems, className, onSelect }: ProblemsProperties) {
  if (problems.length === 0) return null;
  return (
    <div className={joinClassNames("problems", className)} role="alert">
      <p className="problems__count">{formatCount(problems.length)}</p>
      <ul>
        {problems.map((problem, index) => {
          const { path } = problem;
          return (
            <li key={index}>
              {path === null ? (
                <p className="problems__problem">{problem.text}</p>
              ) : (
                <button
                  type="button"
                  className="problems__problem problems__problem--link"
                  onClick={() => onSelect(path)}
                >
                  {problem.text}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
