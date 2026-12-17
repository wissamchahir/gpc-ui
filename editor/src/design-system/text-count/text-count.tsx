import type { Overflow } from "gpc-ui/generator/menu/problem.ts";
import { joinClassNames } from "../class-names.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import "./text-count.css";

type TextCountProperties = {
  identifier: string;
  overflow: Overflow;
  className?: string;
};

export function TextCount({ identifier, overflow, className }: TextCountProperties) {
  return (
    <span id={identifier} className={joinClassNames("text-count", className)}>
      {overflow.length}/{overflow.limit}
      <VisuallyHidden element="span"> characters</VisuallyHidden>
    </span>
  );
}
