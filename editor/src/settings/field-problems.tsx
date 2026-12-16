import { joinClassNames } from "../design-system/class-names.ts";
import { Icon } from "../design-system/icon/icon.tsx";
import "./field-problems.css";

type FieldProblemsProperties = { messages: readonly string[]; className?: string };

export function FieldProblems({ messages, className }: FieldProblemsProperties) {
  if (messages.length === 0) return null;
  return (
    <ul className={joinClassNames("field-problems", className)}>
      {messages.map((message, index) => (
        <li key={index} className="field-problems__problem">
          <Icon name="error" />
          {message}
        </li>
      ))}
    </ul>
  );
}
