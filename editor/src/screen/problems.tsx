import { joinClassNames } from "../design-system/class-names.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Path } from "../document/path.ts";
import { findByName } from "./find-by-name.ts";
import "./problems.css";

const LIST_MARKER = /^- /;
const QUOTED_NAME = /"([^"]+)"/;

type ProblemsProperties = {
  file: MenuFile;
  problems: readonly string[];
  className: string;
  onSelect: (path: Path) => void;
};

const formatCount = (count: number): string => (count === 1 ? "1 problem" : `${count} problems`);

function findSubject(file: MenuFile, text: string): Path | null {
  const name = QUOTED_NAME.exec(text)?.[1];
  return name === undefined ? null : findByName(file, name);
}

export function Problems({ file, problems, className, onSelect }: ProblemsProperties) {
  if (problems.length === 0) return null;
  return (
    <div className={joinClassNames("problems", className)} role="alert">
      <p className="problems__count">{formatCount(problems.length)}</p>
      <ul>
        {problems.map((problem, index) => {
          const text = problem.replace(LIST_MARKER, "");
          const subject = findSubject(file, text);
          return (
            <li key={index}>
              {subject === null ? (
                <p className="problems__problem">{text}</p>
              ) : (
                <button
                  type="button"
                  className="problems__problem problems__problem--link"
                  onClick={() => onSelect(subject)}
                >
                  {text}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
