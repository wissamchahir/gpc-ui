import type { ReactNode } from "react";
import "./visually-hidden.css";

type VisuallyHiddenProperties = {
  element: "h1" | "span";
  role?: "status";
  children?: ReactNode;
};

export function VisuallyHidden({ element: Tag, role, children }: VisuallyHiddenProperties) {
  return (
    <Tag className="visually-hidden" role={role}>
      {children}
    </Tag>
  );
}
