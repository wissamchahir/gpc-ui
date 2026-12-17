import { joinClassNames } from "../design-system/class-names.ts";
import { Icon } from "../design-system/icon/icon.tsx";
import "./field-problems.css";

type FieldProblemsProperties = {
  messages: readonly string[];
  identifier?: string;
  className?: string;
};

export function FieldProblems({ messages, identifier, className }: FieldProblemsProperties) {
  if (messages.length === 0) return null;
  return (
    <ul id={identifier} className={joinClassNames("field-problems", className)}>
      {messages.map((message, index) => (
        <li key={index} className="field-problems__problem">
          <Icon name="error" />
          {message}
        </li>
      ))}
    </ul>
  );
}
