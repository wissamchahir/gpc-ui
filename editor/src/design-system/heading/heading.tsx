import type { ReactNode } from "react";
import "./heading.css";

export function Heading({ element: Tag, children }: { element: "h2" | "h3"; children: ReactNode }) {
  return <Tag className="heading">{children}</Tag>;
}
